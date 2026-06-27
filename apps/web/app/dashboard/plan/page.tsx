"use client";

import { useState } from "react";
import { api, type DailyPlan } from "@/lib/api";
import { useApi } from "@/lib/hooks";
import { relativeDate } from "@/lib/format";
import { Card, EmptyState, SectionTitle, Skeleton, Spinner } from "@/components/ui";
import { IconClipboard, IconShield, IconSparkles } from "@/components/icons";

async function fetchPlan(): Promise<DailyPlan | null> {
  try {
    return await api.get<DailyPlan>("/plan/today");
  } catch {
    return null;
  }
}

const AGENT_COLOR: Record<string, string> = {
  finance: "from-emerald-500 to-emerald-600",
  hustle: "from-cyan-500 to-cyan-600",
  goal: "from-violet-500 to-violet-600",
  orchestrator: "from-brand to-brand-soft",
};

export default function PlanPage() {
  const { data: plan, loading, refetch, setData } = useApi(fetchPlan, []);
  const [busy, setBusy] = useState(false);

  async function generate() {
    setBusy(true);
    try {
      const p = await api.post<DailyPlan>("/plan/generate");
      setData(p);
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <Skeleton className="h-64 w-full" />;

  return (
    <div className="space-y-6 fade-up">
      <Card glow className="border-brand/30 bg-gradient-to-br from-brand/10 via-panel/80 to-cyan-500/5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-brand to-cyan-500 text-white">
              <IconClipboard width={22} height={22} />
            </span>
            <div>
              <p className="text-xs uppercase tracking-widest text-slate-500">Daily Action Plan</p>
              <h2 className="text-xl font-bold">{plan ? relativeDate(plan.plan_date) : "Not generated yet"}</h2>
            </div>
          </div>
          <button onClick={generate} disabled={busy}
            className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-brand to-cyan-500 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-brand/20 transition hover:opacity-90 disabled:opacity-60">
            {busy ? <Spinner /> : <IconSparkles width={16} height={16} />}
            {busy ? "Synthesizing…" : plan ? "Regenerate plan" : "Generate plan"}
          </button>
        </div>
        {plan?.summary && <p className="mt-4 max-w-3xl text-slate-200">{plan.summary}</p>}
      </Card>

      {!plan ? (
        <EmptyState title="No plan for today yet" hint="Click “Generate plan” — the CEO agent will synthesize one from your data." />
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <SectionTitle icon={<IconSparkles width={15} height={15} />} title={`Focus today (${plan.focus_items.length})`} />
            <ol className="relative space-y-4 border-l border-edge pl-6">
              {plan.focus_items.map((f, i) => (
                <li key={i} className="relative">
                  <span className={`absolute -left-[31px] grid h-6 w-6 place-items-center rounded-full bg-gradient-to-br text-xs font-bold text-white ${AGENT_COLOR[f.agent] ?? "from-slate-500 to-slate-600"}`}>
                    {i + 1}
                  </span>
                  <Card className="hover:-translate-y-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="font-semibold">{f.title}</h4>
                      <span className="text-[10px] uppercase tracking-wide text-slate-500">{f.agent}</span>
                    </div>
                    <p className="mt-1 text-sm text-slate-400">{f.why}</p>
                  </Card>
                </li>
              ))}
            </ol>
          </div>

          <div>
            <SectionTitle icon={<IconShield width={15} height={15} />} title="Watch out for" />
            <Card className="border-amber-500/30">
              {plan.avoid_items && plan.avoid_items.length ? (
                <ul className="space-y-3">
                  {plan.avoid_items.map((a, i) => (
                    <li key={i} className="flex gap-2 text-sm text-slate-300">
                      <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400" />
                      {a}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-slate-500">Nothing critical flagged. Keep your momentum. 🚀</p>
              )}
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
