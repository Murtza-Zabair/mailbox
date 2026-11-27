import { getCustomerOrder } from "@/business-logic/orders/order-service";
import { getAuthenticatedUser } from "@/lib/auth";
import { apiError } from "@/lib/api-response";
import { NextResponse } from "next/server";

export async function GET(_request: Request, context: RouteContext<"/api/orders/[id]">) {
  const user = await getAuthenticatedUser();

  if (!user) {
    return apiError(401, "UNAUTHORIZED", "Login is required.");
  }

  const { id } = await context.params;
  const order = await getCustomerOrder(user.id, id);

  if (!order) {
    return apiError(404, "ORDER_NOT_FOUND", "Order was not found.");
  }

  return NextResponse.json({ data: { order } });
}
