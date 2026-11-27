import type { MailboxStatus, OrderStatus } from "@/networking/orders/order-networking";

const styles: Record<OrderStatus | MailboxStatus, string> = {
  ACTIVE: "bg-emerald-50 text-emerald-700 ring-emerald-100",
  FAILED: "bg-red-50 text-red-700 ring-red-100",
  PENDING: "bg-amber-50 text-amber-700 ring-amber-100",
  PROVISIONING: "bg-sky-50 text-sky-700 ring-sky-100",
};

export function StatusBadge({ status }: { status: OrderStatus | MailboxStatus }) {
  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${styles[status]}`}>
      {status.charAt(0) + status.slice(1).toLowerCase()}
    </span>
  );
}
