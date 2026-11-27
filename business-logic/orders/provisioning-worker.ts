import { getMailboxProvider } from "@/business-logic/providers/mailbox-provider";
import { prisma } from "@/lib/prisma";

const WORKER_CONCURRENCY = 3;
const STALE_JOB_TIMEOUT_MS = 5 * 60 * 1000;

async function claimNextJob() {
  while (true) {
    const job = await prisma.provisioningJob.findFirst({
      where: {
        status: "PENDING",
        order: { status: { in: ["PENDING", "PROVISIONING", "ACTIVE"] }, isCancelled: false },
      },
      orderBy: { createdAt: "asc" },
    });

    if (!job) {
      return null;
    }

    const claim = await prisma.provisioningJob.updateMany({
      where: { id: job.id, status: "PENDING" },
      data: { status: "PROCESSING", lockedAt: new Date(), attempts: { increment: 1 } },
    });

    if (claim.count === 1) {
      return job;
    }
  }
}

async function markOrderAsProvisioning(orderId: string) {
  return prisma.$transaction(async (transaction) => {
    const currentOrder = await transaction.order.findUnique({ where: { id: orderId } });

    if (!currentOrder || currentOrder.isCancelled) {
      await transaction.provisioningJob.update({
        where: { orderId },
        data: { status: "CANCELLED", completedAt: new Date() },
      });
      return null;
    }

    if (currentOrder.status === "PROVISIONING" || currentOrder.status === "ACTIVE") {
      return currentOrder;
    }

    const update = await transaction.order.updateMany({
      where: { id: orderId, status: "PENDING", isCancelled: false },
      data: { status: "PROVISIONING", provisioningStartedAt: new Date(), provisioningAttempt: { increment: 1 } },
    });

    if (update.count === 0) {
      await transaction.provisioningJob.update({
        where: { orderId },
        data: { status: "CANCELLED", completedAt: new Date() },
      });
      return null;
    }

    const order = await transaction.order.findUniqueOrThrow({ where: { id: orderId } });
    await transaction.orderLog.create({
      data: {
        orderId,
        actor: "WORKER",
        action: "STATUS_CHANGED",
        fromStatus: "PENDING",
        toStatus: "PROVISIONING",
      },
    });

    return order;
  });
}

async function finishOrder(orderId: string) {
  return prisma.$transaction(async (transaction) => {
    const [order, activeMailboxes, failedMailboxes] = await Promise.all([
      transaction.order.findUniqueOrThrow({ where: { id: orderId } }),
      transaction.mailbox.count({ where: { orderId, status: "ACTIVE" } }),
      transaction.mailbox.count({ where: { orderId, status: "FAILED" } }),
    ]);
    const status = activeMailboxes > 0 ? "ACTIVE" : "FAILED";

    await transaction.order.update({
      where: { id: orderId },
      data: { status, totalMailboxes: activeMailboxes, failedMailboxes },
    });
    if (order.status !== status) {
      await transaction.orderLog.create({
        data: {
          orderId,
          actor: "WORKER",
          action: "STATUS_CHANGED",
          fromStatus: order.status,
          toStatus: status,
        },
      });
    }
    await transaction.provisioningJob.update({
      where: { orderId },
      data: { status: status === "ACTIVE" ? "COMPLETED" : "FAILED", completedAt: new Date() },
    });
  });
}

async function failOrder(orderId: string, error: unknown) {
  const message = error instanceof Error ? error.message : "Unexpected provisioning failure.";

  await prisma.$transaction(async (transaction) => {
    await transaction.mailbox.updateMany({
      where: { orderId, status: "PROVISIONING" },
      data: { status: "FAILED", errorMessage: message },
    });
    const [activeMailboxes, failedMailboxes] = await Promise.all([
      transaction.mailbox.count({ where: { orderId, status: "ACTIVE" } }),
      transaction.mailbox.count({ where: { orderId, status: "FAILED" } }),
    ]);
    await transaction.order.updateMany({
      where: { id: orderId, status: "PROVISIONING" },
      data: { status: "FAILED", totalMailboxes: activeMailboxes, failedMailboxes },
    });
    await transaction.orderLog.create({
      data: {
        orderId,
        actor: "WORKER",
        action: "STATUS_CHANGED",
        fromStatus: "PROVISIONING",
        toStatus: "FAILED",
        message,
      },
    });
    await transaction.provisioningJob.update({
      where: { orderId },
      data: { status: "FAILED", completedAt: new Date(), lastError: message },
    });
  });
}

async function processJob(orderId: string) {
  const order = await markOrderAsProvisioning(orderId);

  if (!order) {
    return;
  }

  try {
    const provider = getMailboxProvider(order.provider);
    const mailboxes = await prisma.mailbox.findMany({
      where: { orderId, status: "PENDING" },
      orderBy: { createdAt: "asc" },
    });

    for (const mailbox of mailboxes) {
      const claim = await prisma.mailbox.updateMany({
        where: { id: mailbox.id, status: "PENDING" },
        data: { status: "PROVISIONING" },
      });

      if (claim.count === 0) {
        continue;
      }

      const result = await provider.provisionMailbox({ mailboxId: mailbox.id, email: mailbox.email });
      await prisma.mailbox.update({
        where: { id: mailbox.id },
        data: result.success
          ? { status: "ACTIVE", providerMailboxId: result.providerMailboxId, errorMessage: null }
          : { status: "FAILED", errorMessage: result.errorMessage },
      });
    }

    await finishOrder(orderId);
  } catch (error) {
    await failOrder(orderId, error);
  }
}

export async function processNextProvisioningJob() {
  const job = await claimNextJob();

  if (!job) {
    return false;
  }

  await processJob(job.orderId);
  return true;
}

export async function processProvisioningQueue() {
  await Promise.all(
    Array.from({ length: WORKER_CONCURRENCY }, async () => {
      while (await processNextProvisioningJob()) {
      }
    }),
  );
}

export async function recoverStaleProvisioningJobs() {
  const staleBefore = new Date(Date.now() - STALE_JOB_TIMEOUT_MS);
  const jobs = await prisma.provisioningJob.findMany({
    where: { status: "PROCESSING", lockedAt: { lt: staleBefore } },
    select: { id: true, orderId: true },
  });

  for (const job of jobs) {
    const released = await prisma.provisioningJob.updateMany({
      where: { id: job.id, status: "PROCESSING", lockedAt: { lt: staleBefore } },
      data: { status: "PENDING", lockedAt: null, lastError: "Recovered after a worker timeout." },
    });

    if (released.count === 1) {
      await prisma.mailbox.updateMany({
        where: { orderId: job.orderId, status: "PROVISIONING" },
        data: { status: "PENDING" },
      });
    }
  }

  return jobs.length;
}
