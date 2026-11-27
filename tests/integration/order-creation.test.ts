import "dotenv/config";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createOrder, retryFailedMailbox } from "@/business-logic/orders/order-service";
import { prisma } from "@/lib/prisma";

const hasDatabase = Boolean(process.env.DATABASE_URL);
const testEmail = `integration-${crypto.randomUUID()}@mailboxes.local`;
let userId = "";

describe.skipIf(!hasDatabase)("order creation", () => {
  beforeAll(async () => {
    const staleUsers = await prisma.user.findMany({
      where: { email: { startsWith: "integration-", endsWith: "@mailboxes.local" } },
      select: { id: true },
    });

    if (staleUsers.length > 0) {
      await prisma.order.deleteMany({ where: { userId: { in: staleUsers.map((user) => user.id) } } });
      await prisma.user.deleteMany({ where: { id: { in: staleUsers.map((user) => user.id) } } });
    }

    const user = await prisma.user.create({
      data: { name: "Integration Customer", email: testEmail, password: "not-used", role: "USER" },
    });
    userId = user.id;
  });

  afterAll(async () => {
    if (userId) {
      await prisma.order.deleteMany({ where: { userId } });
      await prisma.user.delete({ where: { id: userId } });
    }
    await prisma.$disconnect();
  });

  it("creates all requested mailboxes once for a repeated idempotency key", async () => {
    const idempotencyKey = crypto.randomUUID();
    const input = { domain: "example.com", provider: "GOOGLE" as const, mailboxCount: 3 };

    const first = await createOrder(userId, input, idempotencyKey);
    const repeated = await createOrder(userId, input, idempotencyKey);
    const mailboxCount = await prisma.mailbox.count({ where: { orderId: first.order.id } });

    expect(first.created).toBe(true);
    expect(repeated.created).toBe(false);
    expect(repeated.order.id).toBe(first.order.id);
    expect(mailboxCount).toBe(3);
  });

  it("lets an admin queue a failed mailbox retry without changing an active order", async () => {
    const order = await createOrder(
      userId,
      { domain: "retry-example.com", provider: "GOOGLE", mailboxCount: 1 },
      crypto.randomUUID(),
    );
    const mailbox = await prisma.mailbox.findFirstOrThrow({ where: { orderId: order.order.id } });

    await prisma.$transaction([
      prisma.order.update({
        where: { id: order.order.id },
        data: { status: "ACTIVE", totalMailboxes: 0, failedMailboxes: 1 },
      }),
      prisma.mailbox.update({ where: { id: mailbox.id }, data: { status: "FAILED", errorMessage: "Mock failure" } }),
      prisma.provisioningJob.update({ where: { orderId: order.order.id }, data: { status: "COMPLETED" } }),
    ]);

    const retriedMailbox = await retryFailedMailbox(order.order.id, mailbox.id, userId);
    const updatedOrder = await prisma.order.findUniqueOrThrow({ where: { id: order.order.id } });
    const updatedJob = await prisma.provisioningJob.findUniqueOrThrow({ where: { orderId: order.order.id } });

    expect(retriedMailbox?.id).toBe(mailbox.id);
    expect(updatedOrder.status).toBe("ACTIVE");
    expect(updatedJob.status).toBe("PENDING");
  });
});
