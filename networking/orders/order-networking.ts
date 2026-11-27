export type OrderStatus = "PENDING" | "PROVISIONING" | "ACTIVE" | "FAILED";
export type MailboxStatus = "PENDING" | "PROVISIONING" | "ACTIVE" | "FAILED";

export type CustomerOrder = {
  id: string;
  orderNumber: string;
  domain: string;
  provider: "GOOGLE" | "MICROSOFT";
  mailboxLimit: number;
  status: OrderStatus;
  isCancelled: boolean;
  totalMailboxes: number;
  failedMailboxes: number;
  provisioningStartedAt: string | null;
  provisioningAttempt: number;
  createdAt: string;
  updatedAt: string;
};

export type Mailbox = {
  id: string;
  email: string;
  username: string;
  status: MailboxStatus;
  providerMailboxId: string | null;
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string;
};

export type OrderLog = {
  id: string;
  action: "ORDER_CREATED" | "STATUS_CHANGED" | "CANCELLED";
  actor: "CUSTOMER" | "ADMIN" | "WORKER";
  fromStatus: OrderStatus | null;
  toStatus: OrderStatus | null;
  message: string | null;
  createdAt: string;
  actorUser: { id: string; name: string; role: "ADMIN" | "USER" } | null;
};

export type OrderDetail = CustomerOrder & {
  mailboxes: Mailbox[];
  logs: OrderLog[];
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
    throw new Error(payload.error?.message ?? `Unable to load orders (HTTP ${response.status}).`);
  }

  return payload.data;
}

export class OrderNetworking {
  async getOrders() {
    const response = await request<{ orders: CustomerOrder[] }>("/api/orders");

    return response.orders;
  }

  async getOrder(orderId: string) {
    const response = await request<{ order: OrderDetail }>(`/api/orders/${orderId}`);

    return response.order;
  }

  async createOrder(
    input: { domain: string; provider: "GOOGLE" | "MICROSOFT"; mailboxCount: number },
    idempotencyKey: string,
  ) {
    const response = await request<{ order: CustomerOrder }>("/api/orders", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Idempotency-Key": idempotencyKey,
      },
      body: JSON.stringify(input),
    });

    return response.order;
  }

  async cancelOrder(orderId: string) {
    await request<{ cancelled: boolean }>(`/api/orders/${orderId}/cancel`, { method: "POST" });
  }
}
