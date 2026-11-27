import { cancelOrder } from "@/business-logic/orders/order-service";
import { getAuthenticatedUser } from "@/lib/auth";
import { apiError } from "@/lib/api-response";
import { NextResponse } from "next/server";

export async function POST(_request: Request, context: RouteContext<"/api/orders/[id]/cancel">) {
  const user = await getAuthenticatedUser();

  if (!user) {
    return apiError(401, "UNAUTHORIZED", "Login is required.");
  }

  const { id } = await context.params;
  const cancelled = await cancelOrder(user.id, id);

  if (!cancelled) {
    return apiError(409, "ORDER_NOT_CANCELLABLE", "Only pending orders can be cancelled.");
  }

  return NextResponse.json({ data: { cancelled: true } });
}
