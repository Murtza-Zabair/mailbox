"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { observer } from "mobx-react-lite";
import { DashboardHeader } from "@/components/orders/dashboard-header";
import { CreateOrderModal } from "@/components/orders/create-order-modal";
import { StatusBadge } from "@/components/orders/status-badge";
import { type OrderListFilter, OrderListViewModel } from "@/viewmodel/orders/order-list-view-model";

const filters: { label: string; value: OrderListFilter }[] = [
  { label: "All orders", value: "ALL" },
  { label: "Active", value: "ACTIVE" },
  { label: "Inactive", value: "INACTIVE" },
];

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(new Date(value));
}

const DashboardPage = observer(function DashboardPage() {
  const [viewModel] = useState(() => new OrderListViewModel());
  const [isCreateOrderOpen, setIsCreateOrderOpen] = useState(false);

  useEffect(() => {
    void viewModel.load();
  }, [viewModel]);

  return (
    <main className="min-h-screen bg-[#f7fbff] text-slate-900">
      <DashboardHeader />
      <section className="mx-auto max-w-6xl px-5 py-10 sm:px-8">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
          <p className="text-sm font-semibold tracking-wide text-sky-700">CUSTOMER PORTAL</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">Your orders</h1>
          <p className="mt-2 text-sm text-slate-500">Track provisioning progress and view mailbox details.</p>
          </div>
          <button
            className="rounded-xl bg-sky-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700"
            onClick={() => setIsCreateOrderOpen(true)}
            type="button"
          >
            Create order
          </button>
        </div>

        <div className="mt-8 flex w-fit rounded-xl border border-sky-100 bg-white p-1">
          {filters.map((filter) => (
            <button
              className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
                viewModel.filter === filter.value
                  ? "bg-sky-100 text-sky-800"
                  : "text-slate-500 hover:bg-sky-50 hover:text-sky-700"
              }`}
              key={filter.value}
              onClick={() => viewModel.setFilter(filter.value)}
              type="button"
            >
              {filter.label}
            </button>
          ))}
        </div>

        {viewModel.isLoading ? (
          <div className="mt-6 rounded-2xl border border-sky-100 bg-white p-10 text-center text-sm text-slate-500">
            Loading your orders…
          </div>
        ) : viewModel.error ? (
          <div className="mt-6 rounded-2xl border border-red-100 bg-red-50 p-5 text-sm text-red-700">
            {viewModel.error}
          </div>
        ) : viewModel.filteredOrders.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-sky-200 bg-white p-12 text-center">
            <p className="font-semibold text-slate-800">No orders to show</p>
            <p className="mt-2 text-sm text-slate-500">Your orders will appear here once they are created.</p>
          </div>
        ) : (
          <div className="mt-6 overflow-hidden rounded-2xl border border-sky-100 bg-white shadow-sm">
            <div className="hidden grid-cols-[1.3fr_1fr_.8fr_.8fr_.8fr] gap-4 border-b border-sky-100 bg-sky-50/60 px-6 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500 md:grid">
              <span>Order</span>
              <span>Provider</span>
              <span>Mailboxes</span>
              <span>Status</span>
              <span>Created</span>
            </div>
            <ul>
              {viewModel.filteredOrders.map((order) => (
                <li key={order.id}>
                  <Link
                    className="grid gap-3 border-b border-sky-50 px-5 py-5 transition last:border-0 hover:bg-sky-50/50 md:grid-cols-[1.3fr_1fr_.8fr_.8fr_.8fr] md:items-center md:gap-4 md:px-6"
                    href={`/dashboard/orders/${order.id}`}
                  >
                    <span>
                      <span className="block font-semibold text-slate-800">{order.domain}</span>
                      <span className="mt-1 block text-xs text-slate-400">{order.orderNumber}</span>
                    </span>
                    <span className="text-sm text-slate-600">{order.provider === "GOOGLE" ? "Google" : "Microsoft"}</span>
                    <span className="text-sm text-slate-600">
                      {order.totalMailboxes}/{order.mailboxLimit} active
                    </span>
                    <span>{order.isCancelled ? <StatusBadge status="FAILED" /> : <StatusBadge status={order.status} />}</span>
                    <span className="text-sm text-slate-500">{formatDate(order.createdAt)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
      <CreateOrderModal
        isOpen={isCreateOrderOpen}
        onClose={() => setIsCreateOrderOpen(false)}
        onCreated={() => void viewModel.load()}
      />
    </main>
  );
});

export default DashboardPage;
