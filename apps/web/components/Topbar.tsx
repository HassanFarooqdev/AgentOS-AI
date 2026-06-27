"use client";

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { api, clearToken, type User } from "@/lib/api";
import { initials } from "@/lib/format";
import { titleFor } from "@/components/nav";
import { IconBell, IconLogout, IconMenu, IconRefresh, IconSparkles } from "@/components/icons";
import { Spinner } from "@/components/ui";

export default function Topbar({ user, onMenu }: { user: User | null; onMenu: () => void }) {
  const pathname = usePathname();
  const router = useRouter();
  const [running, setRunning] = useState(false);

  async function runAgents() {
    setRunning(true);
    try {
      await api.post("/plan/generate");
      window.location.reload();
    } catch {
      setRunning(false);
    }
  }

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-edge bg-ink/70 px-4 backdrop-blur lg:px-6">
      <button className="text-slate-400 hover:text-white lg:hidden" onClick={onMenu} aria-label="Menu">
        <IconMenu />
      </button>

      <div>
        <h1 className="text-lg font-bold leading-tight">{titleFor(pathname)}</h1>
        <p className="hidden text-xs text-slate-500 sm:block">
          {new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
        </p>
      </div>

      <div className="ml-auto flex items-center gap-2">
        <button
          onClick={runAgents}
          disabled={running}
          className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-brand to-cyan-500 px-3.5 py-2 text-sm font-semibold text-white shadow-lg shadow-brand/20 transition hover:opacity-90 disabled:opacity-60"
        >
          {running ? <Spinner /> : <IconSparkles width={16} height={16} />}
          <span className="hidden sm:inline">{running ? "Running agents…" : "Run agents"}</span>
        </button>

        <button className="relative grid h-9 w-9 place-items-center rounded-xl border border-edge text-slate-400 hover:text-white">
          <IconBell width={18} height={18} />
          <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-rose-500" />
        </button>

        <button
          className="grid h-9 w-9 place-items-center rounded-xl border border-edge text-slate-400 hover:text-white"
          onClick={() => router.refresh()}
          title="Refresh"
        >
          <IconRefresh width={18} height={18} />
        </button>

        <div className="ml-1 flex items-center gap-2 rounded-xl border border-edge py-1 pl-1 pr-2">
          <span className="grid h-7 w-7 place-items-center rounded-lg bg-brand/20 text-xs font-bold text-brand-soft">
            {user ? initials(user.full_name || user.email) : "··"}
          </span>
          <div className="hidden leading-tight md:block">
            <p className="max-w-[120px] truncate text-xs font-semibold">
              {user?.full_name || user?.email || "—"}
            </p>
            <p className="text-[10px] uppercase tracking-wide text-slate-500">{user?.plan ?? "free"} plan</p>
          </div>
          <button
            className="ml-1 text-slate-500 hover:text-rose-400"
            title="Log out"
            onClick={() => {
              clearToken();
              router.replace("/login");
            }}
          >
            <IconLogout width={16} height={16} />
          </button>
        </div>
      </div>
    </header>
  );
}
