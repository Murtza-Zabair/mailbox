"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { observer } from "mobx-react-lite";
import { DashboardHeader } from "@/components/orders/dashboard-header";
import { StatusBadge } from "@/components/orders/status-badge";
import type { MailboxStatus } from "@/networking/orders/order-networking";
import { type MailboxFilter, OrderDetailViewModel } from "@/viewmodel/orders/order-detail-view-model";

const filters: { label: string; value: MailboxFilter }[] = [
  { label: "All", value: "ALL" },
  { label: "Success", value: "ACTIVE" },
  { label: "Pending", value: "PENDING" },
  { label: "Provisioning", value: "PROVISIONING" },
  { label: "Failed", value: "FAILED" },
];

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

function actorLabel(actor: "CUSTOMER" | "ADMIN" | "WORKER") {
  return actor.charAt(0) + actor.slice(1).toLowerCase();
}

type OrderDetailPageProps = {
  params: Promise<{ id: string }>;
};

const OrderDetailPage = observer(function OrderDetailPage({ params }: OrderDetailPageProps) {
  const [viewModel] = useState(() => new OrderDetailViewModel());
  const [orderId, setOrderId] = useState<string | null>(null);

  useEffect(() => {
    void params.then((value) => {
      setOrderId(value.id);
      void viewModel.load(value.id);
    });
  }, [params, viewModel]);

  useEffect(() => {
    if (!orderId || !["PENDING", "PROVISIONING"].includes(viewModel.order?.status ?? "")) {
      return;
    }

    const intervalId = window.setInterval(() => void viewModel.load(orderId), 5_000);

    return () => window.clearInterval(intervalId);
  }, [orderId, viewModel, viewModel.order?.status]);

  const order = viewModel.order;

  return (
    <main className="min-h-screen bg-[#f7fbff] text-slate-900">
      <DashboardHeader />
      <section className="mx-auto max-w-6xl px-5 py-8 sm:px-8">
        <Link className="inline-flex text-sm font-medium text-sky-700 hover:text-sky-800" href="/dashboard">
          ← Back to orders
        </Link>

        {viewModel.isLoading || !orderId ? (
          <div className="mt-6 rounded-2xl border border-sky-100 bg-white p-10 text-center text-sm text-slate-500">Loading order…</div>
        ) : viewModel.error || !order ? (
          <div className="mt-6 rounded-2xl border border-red-100 bg-red-50 p-5 text-sm text-red-700">
            {viewModel.error || "Order was not found."}
          </div>
        ) : (
          <>
            <div className="mt-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
              <div>
                <p className="text-sm font-semibold tracking-wide text-sky-700">ORDER DETAILS</p>
                <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">{order.domain}</h1>
                <p className="mt-2 text-sm text-slate-500">{order.orderNumber}</p>
              </div>
              <div className="flex items-center gap-3">
                {order.status === "PENDING" && !order.isCancelled && (
                  <button
                    className="rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                    disabled={viewModel.isCancelling}
                    onClick={() => void viewModel.cancelOrder()}
                    type="button"
                  >
                    {viewModel.isCancelling ? "Cancelling…" : "Cancel order"}
                  </button>
                )}
                <StatusBadge status={order.status} />
              </div>
            </div>

            <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                ["Provider", order.provider === "GOOGLE" ? "Google" : "Microsoft"],
                ["Requested mailboxes", String(order.mailboxLimit)],
                ["Active mailboxes", String(order.totalMailboxes)],
                ["Failed mailboxes", String(order.failedMailboxes)],
              ].map(([label, value]) => (
                <div className="rounded-2xl border border-sky-100 bg-white p-5 shadow-sm" key={label}>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{label}</p>
                  <p className="mt-2 text-xl font-semibold text-slate-800">{value}</p>
                </div>
              ))}
            </div>

            <section className="mt-8 overflow-hidden rounded-2xl border border-sky-100 bg-white shadow-sm">
              <div className="flex flex-col gap-4 border-b border-sky-100 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                <div>
                  <h2 className="font-semibold text-slate-800">Mailboxes</h2>
                  <p className="mt-1 text-sm text-slate-500">{viewModel.filteredMailboxes.length} of {order.mailboxes.length} shown</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {filters.map((filter) => (
                    <button
                      className={`rounded-lg px-3 py-2 text-xs font-semibold transition ${
                        viewModel.mailboxFilter === filter.value
                          ? "bg-sky-100 text-sky-800"
                          : "bg-slate-50 text-slate-500 hover:bg-sky-50 hover:text-sky-700"
                      }`}
                      key={filter.value}
                      onClick={() => viewModel.setMailboxFilter(filter.value)}
                      type="button"
                    >
                      {filter.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="divide-y divide-sky-50">
                {viewModel.filteredMailboxes.map((mailbox) => (
                  <div className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6" key={mailbox.id}>
                    <div>
                      <p className="font-medium text-slate-800">{mailbox.email}</p>
                      {mailbox.errorMessage && <p className="mt-1 text-sm text-red-600">{mailbox.errorMessage}</p>}
                    </div>
                    <StatusBadge status={mailbox.status as MailboxStatus} />
                  </div>
                ))}
              </div>
            </section>

            <section className="mt-8 rounded-2xl border border-sky-100 bg-white p-5 shadow-sm sm:p-6">
              <h2 className="font-semibold text-slate-800">Audit log</h2>
              <ol className="mt-5 space-y-4">
                {order.logs.map((log) => (
                  <li className="border-l-2 border-sky-200 pl-4" key={log.id}>
                    <p className="text-sm font-medium text-slate-700">
                      {log.message || `${log.fromStatus ?? "New"} → ${log.toStatus ?? "Updated"}`}
                    </p>
                    <p className="mt-1 text-xs text-slate-400">{actorLabel(log.actor)} · {formatDate(log.createdAt)}</p>
                  </li>
                ))}
              </ol>
            </section>
          </>
        )}
      </section>
    </main>
  );
});

export default OrderDetailPage;
