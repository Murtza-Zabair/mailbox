import { retryOrder } from "@/business-logic/orders/order-service";
import { getAdminUser } from "@/lib/auth";
import { apiError } from "@/lib/api-response";
import { NextResponse } from "next/server";

export async function POST(_request: Request, context: RouteContext<"/api/admin/orders/[id]/retry">) {
  const admin = await getAdminUser();

  if (!admin) {
    return apiError(403, "FORBIDDEN", "Administrator access is required.");
  }

  const { id } = await context.params;
  const order = await retryOrder(id, admin.id);

  if (!order) {
    return apiError(409, "ORDER_NOT_RETRYABLE", "Only failed orders can be retried.");
  }

  return NextResponse.json({ data: { order } });
}
