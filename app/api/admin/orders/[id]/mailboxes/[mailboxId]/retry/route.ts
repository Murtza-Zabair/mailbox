import { retryFailedMailbox } from "@/business-logic/orders/order-service";
import { getAdminUser } from "@/lib/auth";
import { apiError } from "@/lib/api-response";
import { NextResponse } from "next/server";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string; mailboxId: string }> },
) {
  const admin = await getAdminUser();

  if (!admin) {
    return apiError(403, "FORBIDDEN", "Administrator access is required.");
  }

  const { id, mailboxId } = await context.params;
  const mailbox = await retryFailedMailbox(id, mailboxId, admin.id);

  if (!mailbox) {
    return apiError(409, "MAILBOX_NOT_RETRYABLE", "Only failed mailboxes in active orders can be retried.");
  }

  return NextResponse.json({ data: { mailbox } });
}
