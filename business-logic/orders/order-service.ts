import { randomUUID } from "node:crypto";
import { canTransitionOrder, type OrderStatusValue } from "@/business-logic/orders/order-state-machine";
import { createOrderSchema, type CreateOrderInput } from "@/business-logic/orders/order-schemas";
import { prisma } from "@/lib/prisma";

export type OrderProvider = "GOOGLE" | "MICROSOFT";
export type { OrderStatusValue } from "@/business-logic/orders/order-state-machine";

export function validateOrderInput(input: unknown) {
  const result = createOrderSchema.safeParse(input);

  return result.success ? result.data : null;
}

export async function createOrder(
  userId: string,
  input: CreateOrderInput,
  idempotencyKey: string,
) {
  const existingOrder = await prisma.order.findUnique({
    where: { userId_idempotencyKey: { userId, idempotencyKey } },
  });

  if (existingOrder) {
    const sameRequest =
      existingOrder.domain === input.domain &&
      existingOrder.provider === input.provider &&
      existingOrder.mailboxLimit === input.mailboxCount;

    return { created: false, conflict: !sameRequest, order: existingOrder };
  }

  const orderNumber = `ORD-${randomUUID().replaceAll("-", "").slice(0, 12).toUpperCase()}`;
  const mailboxes = Array.from({ length: input.mailboxCount }, (_, index) => {
    const username = `mailbox-${orderNumber.slice(-8).toLowerCase()}-${index + 1}`;

    return { username, email: `${username}@${input.domain}` };
  });

  try {
    const order = await prisma.order.create({
      data: {
        orderNumber,
        userId,
        domain: input.domain,
        provider: input.provider,
        mailboxLimit: input.mailboxCount,
        idempotencyKey,
        mailboxes: { create: mailboxes },
        logs: {
          create: {
            actor: "CUSTOMER",
            actorUserId: userId,
            action: "ORDER_CREATED",
            toStatus: "PENDING",
            message: "Order created and queued for provisioning.",
          },
        },
        provisioningJob: { create: {} },
      },
    });

    return { created: true, conflict: false, order };
  } catch (error) {
    if ((error as { code?: string }).code !== "P2002") {
      throw error;
    }

    const duplicateOrder = await prisma.order.findUnique({
      where: { userId_idempotencyKey: { userId, idempotencyKey } },
    });

    if (!duplicateOrder) {
      throw error;
    }

    const sameRequest =
      duplicateOrder.domain === input.domain &&
      duplicateOrder.provider === input.provider &&
      duplicateOrder.mailboxLimit === input.mailboxCount;

    return { created: false, conflict: !sameRequest, order: duplicateOrder };
  }
}

export function getCustomerOrders(userId: string) {
  return prisma.order.findMany({
    where: { userId },
    select: {
      id: true,
      orderNumber: true,
      domain: true,
      provider: true,
      mailboxLimit: true,
      status: true,
      isCancelled: true,
      totalMailboxes: true,
      failedMailboxes: true,
      provisioningStartedAt: true,
      provisioningAttempt: true,
      createdAt: true,
      updatedAt: true,
    },
    orderBy: { createdAt: "desc" },
  });
}

export function getCustomerOrder(userId: string, orderId: string) {
  return prisma.order.findFirst({
    where: { id: orderId, userId },
    select: {
      id: true,
      orderNumber: true,
      domain: true,
      provider: true,
      mailboxLimit: true,
      status: true,
      isCancelled: true,
      totalMailboxes: true,
      failedMailboxes: true,
      provisioningStartedAt: true,
      provisioningAttempt: true,
      createdAt: true,
      updatedAt: true,
      mailboxes: { orderBy: { createdAt: "asc" } },
      logs: {
        orderBy: { createdAt: "desc" },
        include: { actorUser: { select: { id: true, name: true, role: true } } },
      },
    },
  });
}

export async function cancelOrder(userId: string, orderId: string) {
  return prisma.$transaction(async (transaction) => {
    const update = await transaction.order.updateMany({
      where: { id: orderId, userId, status: "PENDING", isCancelled: false },
      data: { isCancelled: true },
    });

    if (update.count === 0) {
      return false;
    }

    await transaction.provisioningJob.updateMany({
      where: { orderId, status: "PENDING" },
      data: { status: "CANCELLED", completedAt: new Date() },
    });
    await transaction.orderLog.create({
      data: {
        orderId,
        actor: "CUSTOMER",
        actorUserId: userId,
        action: "CANCELLED",
        message: "Order cancelled before provisioning started.",
      },
    });

    return true;
  });
}

export async function listAdminOrders(filters: {
  status?: OrderStatusValue;
  provider?: OrderProvider;
  page: number;
  pageSize: number;
}) {
  const where = {
    ...(filters.status ? { status: filters.status } : {}),
    ...(filters.provider ? { provider: filters.provider } : {}),
  };
  const [orders, total] = await prisma.$transaction([
    prisma.order.findMany({
      where,
      include: { user: { select: { id: true, name: true, email: true } } },
      orderBy: { createdAt: "desc" },
      skip: (filters.page - 1) * filters.pageSize,
      take: filters.pageSize,
    }),
    prisma.order.count({ where }),
  ]);

  return { orders, total };
}

export function getAdminOrder(orderId: string) {
  return prisma.order.findUnique({
    where: { id: orderId },
    include: {
      user: { select: { id: true, name: true, email: true } },
      mailboxes: { orderBy: { createdAt: "asc" } },
      logs: {
        orderBy: { createdAt: "desc" },
        include: { actorUser: { select: { id: true, name: true, role: true } } },
      },
    },
  });
}

export async function transitionOrder(
  orderId: string,
  targetStatus: OrderStatusValue,
  actorUserId: string,
  actor: "ADMIN" | "WORKER",
) {
  return prisma.$transaction(async (transaction) => {
    const order = await transaction.order.findUnique({ where: { id: orderId } });

    if (!order || order.isCancelled || !canTransitionOrder(order.status, targetStatus)) {
      return null;
    }

    const updatedOrder = await transaction.order.update({
      where: { id: orderId },
      data: { status: targetStatus },
    });
    await transaction.orderLog.create({
      data: {
        orderId,
        actor,
        actorUserId: actor === "ADMIN" ? actorUserId : null,
        action: "STATUS_CHANGED",
        fromStatus: order.status,
        toStatus: targetStatus,
      },
    });

    return updatedOrder;
  });
}

export async function retryOrder(orderId: string, adminUserId: string) {
  return prisma.$transaction(async (transaction) => {
    const order = await transaction.order.findUnique({ where: { id: orderId } });

    if (!order || order.isCancelled || order.status !== "FAILED") {
      return null;
    }

    await transaction.order.update({
      where: { id: orderId },
      data: { status: "PENDING", provisioningStartedAt: null },
    });
    await transaction.mailbox.updateMany({
      where: { orderId, status: "FAILED" },
      data: { status: "PENDING", errorMessage: null },
    });
    await transaction.provisioningJob.update({
      where: { orderId },
      data: { status: "PENDING", lockedAt: null, completedAt: null, lastError: null },
    });
    await transaction.orderLog.create({
      data: {
        orderId,
        actor: "ADMIN",
        actorUserId: adminUserId,
        action: "STATUS_CHANGED",
        fromStatus: "FAILED",
        toStatus: "PENDING",
        message: "Provisioning retry queued.",
      },
    });

    return transaction.order.findUnique({ where: { id: orderId } });
  });
}

export async function retryFailedMailbox(orderId: string, mailboxId: string, adminUserId: string) {
  return prisma.$transaction(async (transaction) => {
    const order = await transaction.order.findUnique({ where: { id: orderId } });

    if (!order || order.isCancelled || order.status !== "ACTIVE") {
      return null;
    }

    const mailbox = await transaction.mailbox.findFirst({
      where: { id: mailboxId, orderId, status: "FAILED" },
    });

    if (!mailbox) {
      return null;
    }

    await transaction.mailbox.update({
      where: { id: mailboxId },
      data: { status: "PENDING", errorMessage: null },
    });
    await transaction.provisioningJob.update({
      where: { orderId },
      data: { status: "PENDING", lockedAt: null, completedAt: null, lastError: null },
    });
    await transaction.orderLog.create({
      data: {
        orderId,
        mailboxId,
        actor: "ADMIN",
        actorUserId: adminUserId,
        action: "STATUS_CHANGED",
        message: `Retry queued for ${mailbox.email}.`,
      },
    });

    return mailbox;
  });
}

export async function updateAdminNotes(orderId: string, notes: string | null) {
  return prisma.order.update({ where: { id: orderId }, data: { adminNotes: notes } });
}
