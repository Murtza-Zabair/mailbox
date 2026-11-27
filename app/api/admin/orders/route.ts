import { listAdminOrders } from "@/business-logic/orders/order-service";
import { getAdminUser } from "@/lib/auth";
import { apiError } from "@/lib/api-response";
import { NextResponse } from "next/server";

const statuses = ["PENDING", "PROVISIONING", "ACTIVE", "FAILED"] as const;
const providers = ["GOOGLE", "MICROSOFT"] as const;

export async function GET(request: Request) {
  if (!(await getAdminUser())) {
    return apiError(403, "FORBIDDEN", "Administrator access is required.");
  }

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status");
  const provider = searchParams.get("provider");
  const page = Number(searchParams.get("page") ?? "1");
  const pageSize = Number(searchParams.get("pageSize") ?? "20");

  if (
    (status && !statuses.includes(status as (typeof statuses)[number])) ||
    (provider && !providers.includes(provider as (typeof providers)[number])) ||
    !Number.isInteger(page) ||
    !Number.isInteger(pageSize) ||
    page < 1 ||
    pageSize < 1 ||
    pageSize > 100
  ) {
    return apiError(400, "INVALID_FILTER", "Status, provider, or pagination is invalid.");
  }

  const result = await listAdminOrders({
    status: status as (typeof statuses)[number] | undefined,
    provider: provider as (typeof providers)[number] | undefined,
    page,
    pageSize,
  });

  return NextResponse.json({
    data: {
      orders: result.orders,
      pagination: { page, pageSize, total: result.total, totalPages: Math.ceil(result.total / pageSize) },
    },
  });
}
