import { createOrder, getCustomerOrders, validateOrderInput } from "@/business-logic/orders/order-service";
import { getAuthenticatedUser } from "@/lib/auth";
import { apiError } from "@/lib/api-response";
import { NextResponse } from "next/server";

function customerOrder(order: { adminNotes: string | null }) {
  const { adminNotes, ...safeOrder } = order;

  void adminNotes;

  return safeOrder;
}

export async function POST(request: Request) {
  const user = await getAuthenticatedUser();

  if (!user) {
    return apiError(401, "UNAUTHORIZED", "Login is required.");
  }

  const idempotencyKey = request.headers.get("idempotency-key")?.trim();

  if (!idempotencyKey || idempotencyKey.length > 128) {
    return apiError(400, "INVALID_IDEMPOTENCY_KEY", "A valid Idempotency-Key header is required.");
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return apiError(400, "INVALID_REQUEST", "Request body must be valid JSON.");
  }

  const input = validateOrderInput(body);

  if (!input) {
    return apiError(400, "INVALID_ORDER", "Domain, provider, and mailbox count are invalid.");
  }

  const result = await createOrder(user.id, input, idempotencyKey);

  if (result.conflict) {
    return apiError(409, "IDEMPOTENCY_CONFLICT", "This idempotency key was used for a different order.");
  }

  return NextResponse.json(
    { data: { order: customerOrder(result.order) } },
    { status: result.created ? 201 : 200 },
  );
}

export async function GET() {
  const user = await getAuthenticatedUser();

  if (!user) {
    return apiError(401, "UNAUTHORIZED", "Login is required.");
  }

  return NextResponse.json({ data: { orders: await getCustomerOrders(user.id) } });
}
