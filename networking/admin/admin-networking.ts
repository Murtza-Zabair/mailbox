import type { CustomerOrder, OrderDetail, OrderStatus } from "@/networking/orders/order-networking";

export type AdminOrder = CustomerOrder & {
  adminNotes: string | null;
  user: { id: string; name: string; email: string };
};

export type AdminOrderDetail = OrderDetail & {
  adminNotes: string | null;
  user: { id: string; name: string; email: string };
};

export type AdminUser = {
  id: string;
  name: string;
  email: string;
  role: "ADMIN" | "USER";
  status: "ACTIVE" | "SUSPENDED";
  createdAt: string;
  _count: { orders: number };
};

type ApiResponse<T> = {
  data?: T;
  error?: { message?: string };
};

async function request<T>(path: string, init?: RequestInit) {
  const response = await fetch(path, { cache: "no-store", ...init });
  const responseText = await response.text();
  let payload: ApiResponse<T> = {};

  if (responseText) {
    try {
      payload = JSON.parse(responseText) as ApiResponse<T>;
    } catch {
      payload = {};
    }
  }

  if (!response.ok || !payload.data) {
    throw new Error(payload.error?.message ?? `Unable to load admin data (HTTP ${response.status}).`);
  }

  return payload.data;
}

export class AdminNetworking {
  async getOrders(filters: { status: OrderStatus | "ALL"; provider: "GOOGLE" | "MICROSOFT" | "ALL"; page: number }) {
    const searchParams = new URLSearchParams({ page: String(filters.page), pageSize: "10" });

    if (filters.status !== "ALL") {
      searchParams.set("status", filters.status);
    }

    if (filters.provider !== "ALL") {
      searchParams.set("provider", filters.provider);
    }

    return request<{
      orders: AdminOrder[];
      pagination: { page: number; pageSize: number; total: number; totalPages: number };
    }>(`/api/admin/orders?${searchParams}`);
  }

  async retryOrder(orderId: string) {
    const response = await request<{ order: AdminOrder }>(`/api/admin/orders/${orderId}/retry`, { method: "POST" });

    return response.order;
  }

  async getOrder(orderId: string) {
    const response = await request<{ order: AdminOrderDetail }>(`/api/admin/orders/${orderId}`);

    return response.order;
  }

  async retryMailbox(orderId: string, mailboxId: string) {
    const response = await request<{ mailbox: { id: string } }>(
      `/api/admin/orders/${orderId}/mailboxes/${mailboxId}/retry`,
      { method: "POST" },
    );

    return response.mailbox;
  }

  async getUsers() {
    const response = await request<{ users: AdminUser[] }>("/api/admin/users");

    return response.users;
  }
}
