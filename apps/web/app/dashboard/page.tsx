"use client";

import { useState } from "react";
import Link from "next/link";
import {
  api,
  type DailyPlan,
  type FinanceSummary,
  type Goal,
  type Insight,
  type RevenueDashboard,
  type Transaction,
  type User,
} from "@/lib/api";
import { useApi } from "@/lib/hooks";
import { money, shortDate } from "@/lib/format";
import { Card, EmptyState, InsightCard, Kpi, ProgressBar, SectionTitle, Skeleton } from "@/components/ui";
import { Donut, TrendArea } from "@/components/charts";
import {
  IconArrow,
  IconClipboard,
  IconCoins,
  IconRocket,
  IconSparkles,
  IconTarget,
  IconWallet,
} from "@/components/icons";

interface Overview {
  user: User;
  summary: FinanceSummary;
  revenue: RevenueDashboard;
  goals: Goal[];
  insights: Insight[];
  txns: Transaction[];
  plan: DailyPlan | null;
}

async function fetchOverview(): Promise<Overview> {
  const [user, summary, revenue, goals, insights, txns] = await Promise.all([
    api.get<User>("/auth/me"),
    api.get<FinanceSummary>("/finance/summary"),
    api.get<RevenueDashboard>("/hustles/revenue"),
    api.get<Goal[]>("/goals"),
    api.get<Insight[]>("/insights"),
    api.get<Transaction[]>("/finance/transactions"),
  ]);
  let plan: DailyPlan | null = null;
  try {
    plan = await api.get<DailyPlan>("/plan/today");
  } catch {
    plan = null;
  }
  return { user, summary, revenue, goals, insights, txns, plan };
}

function cashflowSeries(txns: Transaction[]) {
  const sorted = [...txns].sort((a, b) => a.date.localeCompare(b.date));
  let cum = 0;
  return sorted.map((t) => {
    cum += t.amount;
    return { label: shortDate(t.date), value: Math.round(cum) };
  });
}

export default function OverviewPage() {
  const { data, loading } = useApi(fetchOverview, []);
  const [question, setQuestion] = useState("How am I doing?");
  const [answer, setAnswer] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);

  async function ask() {
    setAsking(true);
    setAnswer("…");
    try {
      const r = await api.post<{ answer: string }>("/agents/ceo/ask", { question });
      setAnswer(r.answer);
    } catch (e) {
      setAnswer(e instanceof Error ? e.message : "Failed");
    } finally {
      setAsking(false);
    }
  }

  if (loading || !data) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-28 w-full" />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-28" />
          ))}
        </div>
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  const { user, summary, revenue, goals, insights, txns, plan } = data;
  const cur = summary.currency;
  const cf = cashflowSeries(txns);
  const warnings = insights.filter((i) => i.severity !== "info").length;
  const cashTone = summary.monthly_cash_flow < 0 ? "crit" : "ok";
  const runwayTone =
    summary.runway_months == null ? "default" : summary.runway_months < 3 ? "crit" : summary.runway_months < 6 ? "warn" : "ok";

  return (
    <div className="space-y-6 fade-up">
      {/* Hero / plan summary */}
      <Card glow className="overflow-hidden border-brand/30 bg-gradient-to-br from-brand/10 via-panel/80 to-cyan-500/5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm text-slate-400">
              Welcome back, <span className="font-semibold text-white">{user.full_name || user.email.split("@")[0]}</span> 👋
            </p>
            <h2 className="mt-1 max-w-3xl text-lg font-semibold leading-snug text-slate-100">
              {plan?.summary ?? "Run your agents to generate today's action plan."}
            </h2>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="text-xs uppercase tracking-wide text-slate-500">Attention</p>
              <p className={`text-2xl font-bold ${warnings ? "text-amber-400" : "text-ok"}`}>{warnings}</p>
            </div>
            <Link href="/dashboard/plan" className="btn flex items-center gap-2">
              View plan <IconArrow width={16} height={16} />
            </Link>
          </div>
        </div>
      </Card>

      {/* KPI row */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Kpi label="Net worth" value={money(summary.net_worth, cur, true)} icon={<IconWallet width={18} height={18} />}
          accent="brand" sub={`${money(summary.total_assets, cur, true)} assets`} />
        <Kpi label="Monthly cash flow" value={money(summary.monthly_cash_flow, cur, true)} tone={cashTone}
          accent="emerald" icon={<IconCoins width={18} height={18} />}
          sub={`${money(summary.monthly_income, cur, true)} in · ${money(summary.monthly_expenses, cur, true)} out`} />
        <Kpi label="Runway" value={summary.runway_months != null ? `${summary.runway_months} mo` : "—"}
          tone={runwayTone} accent="amber" icon={<IconTarget width={18} height={18} />}
          sub={`~${money(summary.avg_monthly_expenses, cur, true)}/mo burn`} />
        <Kpi label="Revenue (30d)" value={money(revenue.total_revenue, cur, true)} accent="cyan"
          icon={<IconRocket width={18} height={18} />}
          sub={`${revenue.sources.length} source${revenue.sources.length === 1 ? "" : "s"}`} />
      </div>

      {/* charts row */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <SectionTitle icon={<IconWallet width={15} height={15} />} title="Cash position (cumulative)" />
          <TrendArea data={cf} color="#6366f1" />
        </Card>
        <Card>
          <SectionTitle icon={<IconRocket width={15} height={15} />} title="Revenue by source" />
          <Donut data={revenue.sources.map((s) => ({ name: s.name, value: s.revenue }))} />
        </Card>
      </div>

      {/* plan + goals row */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <SectionTitle
            icon={<IconClipboard width={15} height={15} />}
            title="Today's action plan"
            action={<Link href="/dashboard/plan" className="text-xs text-brand-soft hover:underline">Open →</Link>}
          />
          {plan && plan.focus_items.length ? (
            <ol className="space-y-2">
              {plan.focus_items.slice(0, 4).map((f, i) => (
                <li key={i} className="flex gap-3 rounded-xl border border-edge bg-ink/50 p-3">
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand text-xs font-bold text-white">
                    {i + 1}
                  </span>
                  <div>
                    <p className="text-sm font-medium">{f.title}</p>
                    <p className="mt-0.5 text-xs text-slate-400">{f.why}</p>
                  </div>
                  <span className="ml-auto text-[10px] uppercase tracking-wide text-slate-600">{f.agent}</span>
                </li>
              ))}
            </ol>
          ) : (
            <EmptyState title="No plan yet" hint="Hit “Run agents” in the top bar." />
          )}
        </Card>

        <Card>
          <SectionTitle icon={<IconTarget width={15} height={15} />} title="Goals"
            action={<Link href="/dashboard/goals" className="text-xs text-brand-soft hover:underline">All →</Link>} />
          <div className="space-y-4">
            {goals.length === 0 && <EmptyState title="No goals yet" />}
            {goals.slice(0, 4).map((g) => (
              <div key={g.id}>
                <div className="flex justify-between text-sm">
                  <span className="truncate pr-2">{g.title}</span>
                  <span className="tabular-nums text-slate-400">{g.progress}%</span>
                </div>
                <div className="mt-1.5">
                  <ProgressBar value={g.progress} accent={g.progress >= 75 ? "bg-emerald-500" : "bg-brand"} />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* CEO ask */}
      <Card className="border-brand/30">
        <SectionTitle icon={<IconSparkles width={15} height={15} />} title="Ask your CEO agent" />
        <div className="flex flex-wrap gap-2">
          {["How am I doing?", "What should I focus on today?", "Where is my biggest risk?"].map((q) => (
            <button key={q} onClick={() => setQuestion(q)}
              className={`rounded-full border px-3 py-1 text-xs transition ${
                question === q ? "border-brand bg-brand/15 text-brand-soft" : "border-edge text-slate-400 hover:text-white"
              }`}>
              {q}
            </button>
          ))}
        </div>
        <div className="mt-3 flex gap-2">
          <input className="input" value={question} onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && ask()} />
          <button className="btn" onClick={ask} disabled={asking}>Ask</button>
        </div>
        {answer && (
          <div className="mt-3 rounded-xl border border-edge bg-ink/50 p-4 text-sm text-slate-200">{answer}</div>
        )}
      </Card>

      {/* insights */}
      <div>
        <SectionTitle icon={<IconSparkles width={15} height={15} />} title="Latest agent insights"
          action={<Link href="/dashboard/insights" className="text-xs text-brand-soft hover:underline">View all →</Link>} />
        {insights.length === 0 ? (
          <EmptyState title="No insights yet" hint="Run the agents to generate insights." />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {insights.slice(0, 6).map((i) => (
              <InsightCard key={i.id} insight={i} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
