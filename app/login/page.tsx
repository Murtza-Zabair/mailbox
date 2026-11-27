"use client";

import { useEffect, useState } from "react";
import { observer } from "mobx-react-lite";
import { useRouter } from "next/navigation";
import { LoginViewModel } from "@/viewmodel/auth/login-view-model";

const LoginPage = observer(function LoginPage() {
  const [viewModel] = useState(() => new LoginViewModel());
  const router = useRouter();

  useEffect(() => {
    if (viewModel.user) {
      router.replace(viewModel.user.role === "ADMIN" ? "/admin" : "/dashboard");
      router.refresh();
    }
  }, [router, viewModel.user]);

  return (
    <main className="min-h-screen bg-[#f7fbff] px-5 py-8 text-slate-900 sm:grid sm:place-items-center">
      <section className="mx-auto w-full max-w-[440px] rounded-3xl border border-sky-100 bg-white p-7 shadow-[0_18px_55px_rgba(14,116,144,0.10)] sm:p-10">
        <div className="mb-9">
          <div className="mb-6 grid size-12 place-items-center rounded-2xl bg-sky-100 text-sky-700">
            <svg aria-hidden="true" className="size-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
              <rect x="3" y="5" width="18" height="14" rx="2" />
              <path d="m3 7 9 6 9-6" />
            </svg>
          </div>
          <p className="mb-2 text-sm font-semibold tracking-wide text-sky-700">MAILBOXES</p>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-950">Welcome back</h1>
          <p className="mt-2 text-sm leading-6 text-slate-500">Sign in to manage your mailbox orders.</p>
        </div>

        <form
            className="space-y-5"
            onSubmit={(event) => {
              event.preventDefault();
              void viewModel.login();
            }}
          >
            <label className="block text-sm font-medium text-slate-700">
              Email address
              <input
                autoComplete="email"
                className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-base outline-none transition placeholder:text-slate-400 focus:border-sky-500 focus:ring-4 focus:ring-sky-100"
                disabled={viewModel.isLoading}
                onChange={(event) => viewModel.setEmail(event.target.value)}
                placeholder="you@company.com"
                type="email"
                value={viewModel.email}
              />
            </label>

            <label className="block text-sm font-medium text-slate-700">
              Password
              <input
                autoComplete="current-password"
                className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-base outline-none transition placeholder:text-slate-400 focus:border-sky-500 focus:ring-4 focus:ring-sky-100"
                disabled={viewModel.isLoading}
                onChange={(event) => viewModel.setPassword(event.target.value)}
                placeholder="Enter your password"
                type="password"
                value={viewModel.password}
              />
            </label>

            {viewModel.error && (
              <p aria-live="polite" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
                {viewModel.error}
              </p>
            )}

            <button
              className="w-full rounded-xl bg-sky-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-sky-700 focus:outline-none focus:ring-4 focus:ring-sky-200 disabled:cursor-not-allowed disabled:bg-sky-300"
              disabled={viewModel.isLoading}
              type="submit"
            >
              {viewModel.isLoading ? "Signing in…" : "Sign in"}
            </button>
        </form>

        <p className="mt-8 text-center text-xs leading-5 text-slate-400">
          Access is provided by your administrator. Registration is not available.
        </p>
      </section>
    </main>
  );
});

export default LoginPage;
