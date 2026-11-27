"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { observer } from "mobx-react-lite";
import { DashboardHeader } from "@/components/orders/dashboard-header";
import { StatusBadge } from "@/components/orders/status-badge";
import { AdminDashboardViewModel } from "@/viewmodel/admin/admin-dashboard-view-model";

type AdminTab = "ORDERS" | "USERS";

const statusOptions = ["ALL", "PENDING", "PROVISIONING", "ACTIVE", "FAILED"] as const;
const providerOptions = ["ALL", "GOOGLE", "MICROSOFT"] as const;

const AdminPage = observer(function AdminPage() {
  const [viewModel] = useState(() => new AdminDashboardViewModel());
  const [tab, setTab] = useState<AdminTab>("ORDERS");

  useEffect(() => {
    void viewModel.loadOrders();
    void viewModel.loadUsers();
  }, [viewModel]);

  return (
    <main className="min-h-screen bg-[#f7fbff] text-slate-900">
      <DashboardHeader homeHref="/admin" />
      <section className="mx-auto max-w-6xl px-5 py-10 sm:px-8">
        <p className="text-sm font-semibold tracking-wide text-sky-700">ADMIN PORTAL</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">Operations dashboard</h1>
        <p className="mt-2 text-sm text-slate-500">Review mailbox orders and customer accounts.</p>

        <div className="mt-8 flex w-fit rounded-xl border border-sky-100 bg-white p-1">
          {(["ORDERS", "USERS"] as const).map((tabItem) => (
            <button
              className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                tab === tabItem ? "bg-sky-100 text-sky-800" : "text-slate-500 hover:bg-sky-50 hover:text-sky-700"
              }`}
              key={tabItem}
              onClick={() => setTab(tabItem)}
              type="button"
            >
              {tabItem.charAt(0) + tabItem.slice(1).toLowerCase()}
            </button>
          ))}
        </div>

        {tab === "ORDERS" ? (
          <section className="mt-6">
            <div className="flex flex-col gap-3 rounded-2xl border border-sky-100 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-slate-500">{viewModel.totalOrders} orders</p>
              <div className="flex flex-wrap gap-3">
                <label className="text-sm text-slate-600">
                  <span className="sr-only">Filter by status</span>
                  <select
                    className="rounded-lg border border-slate-200 bg-white px-3 py-2 outline-none focus:border-sky-500"
                    onChange={(event) => viewModel.setStatus(event.target.value as typeof viewModel.status)}
                    value={viewModel.status}
                  >
                    {statusOptions.map((status) => <option key={status} value={status}>{status === "ALL" ? "All statuses" : status}</option>)}
                  </select>
                </label>
                <label className="text-sm text-slate-600">
                  <span className="sr-only">Filter by provider</span>
                  <select
                    className="rounded-lg border border-slate-200 bg-white px-3 py-2 outline-none focus:border-sky-500"
                    onChange={(event) => viewModel.setProvider(event.target.value as typeof viewModel.provider)}
                    value={viewModel.provider}
                  >
                    {providerOptions.map((provider) => <option key={provider} value={provider}>{provider === "ALL" ? "All providers" : provider}</option>)}
                  </select>
                </label>
              </div>
            </div>

            {viewModel.ordersError ? (
              <p className="mt-4 rounded-xl bg-red-50 p-4 text-sm text-red-700">{viewModel.ordersError}</p>
            ) : viewModel.isLoadingOrders ? (
              <p className="mt-4 rounded-2xl border border-sky-100 bg-white p-10 text-center text-sm text-slate-500">Loading orders…</p>
            ) : (
              <div className="mt-4 overflow-hidden rounded-2xl border border-sky-100 bg-white shadow-sm">
                <div className="hidden grid-cols-[1.2fr_1.1fr_.7fr_.7fr_.7fr] gap-4 border-b border-sky-100 bg-sky-50/60 px-6 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500 md:grid">
                  <span>Order</span><span>Customer</span><span>Provider</span><span>Status</span><span>Action</span>
                </div>
                {viewModel.orders.map((order) => (
                  <div className="grid gap-3 border-b border-sky-50 px-5 py-5 last:border-0 md:grid-cols-[1.2fr_1.1fr_.7fr_.7fr_.7fr] md:items-center md:gap-4 md:px-6" key={order.id}>
                    <div><Link className="font-semibold text-slate-800 hover:text-sky-700" href={`/admin/orders/${order.id}`}>{order.domain}</Link><p className="mt-1 text-xs text-slate-400">{order.orderNumber}</p></div>
                    <div><p className="text-sm text-slate-700">{order.user.name}</p><p className="mt-1 text-xs text-slate-400">{order.user.email}</p></div>
                    <p className="text-sm text-slate-600">{order.provider === "GOOGLE" ? "Google" : "Microsoft"}</p>
                    <div><StatusBadge status={order.status} /></div>
                    <div className="flex w-fit items-center gap-2">
                      <Link className="rounded-lg border border-sky-200 px-3 py-2 text-xs font-semibold text-sky-700 hover:bg-sky-50" href={`/admin/orders/${order.id}`}>View details</Link>
                      {order.status === "FAILED" && !order.isCancelled && (
                        <button
                          className="rounded-lg bg-sky-600 px-3 py-2 text-xs font-semibold text-white hover:bg-sky-700 disabled:bg-sky-300"
                          disabled={viewModel.isRetryingOrderId === order.id}
                          onClick={() => void viewModel.retryOrder(order.id)}
                          type="button"
                        >
                          {viewModel.isRetryingOrderId === order.id ? "Retrying…" : "Retry"}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-5 flex items-center justify-end gap-3 text-sm">
              <button className="rounded-lg border border-slate-200 px-3 py-2 disabled:opacity-40" disabled={viewModel.page === 1} onClick={() => viewModel.setPage(viewModel.page - 1)} type="button">Previous</button>
              <span className="text-slate-500">Page {viewModel.page} of {viewModel.totalPages}</span>
              <button className="rounded-lg border border-slate-200 px-3 py-2 disabled:opacity-40" disabled={viewModel.page >= viewModel.totalPages} onClick={() => viewModel.setPage(viewModel.page + 1)} type="button">Next</button>
            </div>
          </section>
        ) : (
          <section className="mt-6 overflow-hidden rounded-2xl border border-sky-100 bg-white shadow-sm">
            {viewModel.usersError ? <p className="p-5 text-sm text-red-700">{viewModel.usersError}</p> : viewModel.isLoadingUsers ? <p className="p-10 text-center text-sm text-slate-500">Loading users…</p> : (
              <>
                <div className="hidden grid-cols-[1.2fr_1fr_.7fr_.7fr_.7fr] gap-4 border-b border-sky-100 bg-sky-50/60 px-6 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500 md:grid">
                  <span>User</span><span>Email</span><span>Role</span><span>Status</span><span>Orders</span>
                </div>
                {viewModel.users.map((user) => (
                  <div className="grid gap-3 border-b border-sky-50 px-5 py-5 last:border-0 md:grid-cols-[1.2fr_1fr_.7fr_.7fr_.7fr] md:items-center md:gap-4 md:px-6" key={user.id}>
                    <span className="font-semibold text-slate-800">{user.name}</span><span className="text-sm text-slate-600">{user.email}</span><span className="text-sm text-slate-600">{user.role === "ADMIN" ? "Admin" : "Customer"}</span><span className="text-sm text-slate-600">{user.status}</span><span className="text-sm text-slate-600">{user._count.orders}</span>
                  </div>
                ))}
              </>
            )}
          </section>
        )}
      </section>
    </main>
  );
});

export default AdminPage;
