"use client";

import { useEffect, useState } from "react";
import { observer } from "mobx-react-lite";
import { CreateOrderViewModel } from "@/viewmodel/orders/create-order-view-model";

type CreateOrderModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onCreated: () => void;
};

const CreateOrderModal = observer(function CreateOrderModal({ isOpen, onClose, onCreated }: CreateOrderModalProps) {
  const [viewModel] = useState(() => new CreateOrderViewModel());

  useEffect(() => {
    if (!isOpen) {
      viewModel.reset();
    }
  }, [isOpen, viewModel]);

  if (!isOpen) {
    return null;
  }

  async function submit() {
    if (await viewModel.submit()) {
      onCreated();
      onClose();
    }
  }

  return (
    <div aria-modal="true" className="fixed inset-0 z-50 grid place-items-center bg-slate-950/30 p-5" role="dialog">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm font-semibold tracking-wide text-sky-700">NEW ORDER</p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">Provision mailboxes</h2>
          </div>
          <button
            aria-label="Close create order dialog"
            className="rounded-lg px-2 py-1 text-xl leading-none text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            disabled={viewModel.isSubmitting}
            onClick={onClose}
            type="button"
          >
            ×
          </button>
        </div>

        <form
          className="mt-6 space-y-5"
          onSubmit={(event) => {
            event.preventDefault();
            void submit();
          }}
        >
          <label className="block text-sm font-medium text-slate-700">
            Domain
            <input
              className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none transition focus:border-sky-500 focus:ring-4 focus:ring-sky-100"
              disabled={viewModel.isSubmitting}
              onChange={(event) => viewModel.setDomain(event.target.value)}
              placeholder="example.com or https://example.com"
              required
              value={viewModel.domain}
            />
          </label>

          <label className="block text-sm font-medium text-slate-700">
            Provider
            <select
              className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 outline-none transition focus:border-sky-500 focus:ring-4 focus:ring-sky-100"
              disabled={viewModel.isSubmitting}
              onChange={(event) => viewModel.setProvider(event.target.value as "GOOGLE" | "MICROSOFT")}
              value={viewModel.provider}
            >
              <option value="GOOGLE">Google</option>
              <option value="MICROSOFT">Microsoft</option>
            </select>
          </label>

          <label className="block text-sm font-medium text-slate-700">
            Mailbox count
            <input
              className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none transition focus:border-sky-500 focus:ring-4 focus:ring-sky-100"
              disabled={viewModel.isSubmitting}
              max="50"
              min="1"
              onChange={(event) => viewModel.setMailboxCount(Number(event.target.value))}
              required
              type="number"
              value={viewModel.mailboxCount}
            />
          </label>

          {viewModel.error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{viewModel.error}</p>}

          <div className="flex justify-end gap-3 pt-1">
            <button
              className="rounded-xl px-4 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-100"
              disabled={viewModel.isSubmitting}
              onClick={onClose}
              type="button"
            >
              Cancel
            </button>
            <button
              className="rounded-xl bg-sky-600 px-4 py-3 text-sm font-semibold text-white hover:bg-sky-700 disabled:bg-sky-300"
              disabled={viewModel.isSubmitting}
              type="submit"
            >
              {viewModel.isSubmitting ? "Creating…" : "Create order"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
});

export { CreateOrderModal };
