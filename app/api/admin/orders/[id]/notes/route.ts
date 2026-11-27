import { updateAdminNotes } from "@/business-logic/orders/order-service";
import { getAdminUser } from "@/lib/auth";
import { apiError } from "@/lib/api-response";
import { NextResponse } from "next/server";

export async function PATCH(request: Request, context: RouteContext<"/api/admin/orders/[id]/notes">) {
  if (!(await getAdminUser())) {
    return apiError(403, "FORBIDDEN", "Administrator access is required.");
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return apiError(400, "INVALID_REQUEST", "Request body must be valid JSON.");
  }

  const notes = (body as { notes?: unknown })?.notes;

  if (notes !== null && (typeof notes !== "string" || notes.length > 2_000)) {
    return apiError(400, "INVALID_NOTES", "Notes must be a string up to 2,000 characters or null.");
  }

  const { id } = await context.params;

  try {
    const order = await updateAdminNotes(id, notes === null ? null : notes.trim());

    return NextResponse.json({ data: { order } });
  } catch (error) {
    if ((error as { code?: string }).code === "P2025") {
      return apiError(404, "ORDER_NOT_FOUND", "Order was not found.");
    }

    throw error;
  }
}
