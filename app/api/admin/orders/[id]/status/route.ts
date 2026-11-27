import { retryOrder } from "@/business-logic/orders/order-service";
import { getAdminUser } from "@/lib/auth";
import { apiError } from "@/lib/api-response";
import { NextResponse } from "next/server";

export async function PATCH(request: Request, context: RouteContext<"/api/admin/orders/[id]/status">) {
  const admin = await getAdminUser();

  if (!admin) {
    return apiError(403, "FORBIDDEN", "Administrator access is required.");
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return apiError(400, "INVALID_REQUEST", "Request body must be valid JSON.");
  }

  if ((body as { status?: unknown })?.status !== "PENDING") {
    return apiError(
      409,
      "INVALID_TRANSITION",
      "Only FAILED to PENDING is an administrator-controlled transition.",
    );
  }

  const { id } = await context.params;
  const order = await retryOrder(id, admin.id);

  if (!order) {
    return apiError(409, "INVALID_TRANSITION", "Only failed orders can return to pending.");
  }

  return NextResponse.json({ data: { order } });
}
