"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AuthNetworking } from "@/networking/auth/auth-networking";

export function DashboardHeader({ homeHref = "/dashboard" }: { homeHref?: string }) {
  const router = useRouter();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  async function logout() {
    setIsLoggingOut(true);

    try {
      await new AuthNetworking().logout();
      router.replace("/login");
      router.refresh();
    } finally {
      setIsLoggingOut(false);
    }
  }

  return (
    <header className="border-b border-sky-100 bg-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4 sm:px-8">
        <a className="flex items-center gap-3" href={homeHref}>
          <span className="grid size-9 place-items-center rounded-xl bg-sky-100 text-sm font-bold text-sky-700">M</span>
          <span className="text-sm font-semibold tracking-wide text-slate-900">MAILBOXES</span>
        </a>
        <button
          className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-sky-50 hover:text-sky-700 disabled:opacity-50"
          disabled={isLoggingOut}
          onClick={() => void logout()}
          type="button"
        >
          {isLoggingOut ? "Signing out…" : "Sign out"}
        </button>
      </div>
    </header>
  );
}
