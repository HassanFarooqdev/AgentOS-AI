"use client";

import { useState } from "react";
import { api, type Insight } from "@/lib/api";
import { useApi } from "@/lib/hooks";
import { Card, EmptyState, InsightCard, Kpi, SectionTitle, Skeleton } from "@/components/ui";
import { IconSparkles } from "@/components/icons";

const fetchInsights = () => api.get<Insight[]>("/insights");

export default function InsightsPage() {
  const { data, loading } = useApi(fetchInsights, []);
  const [agent, setAgent] = useState<string>("all");
  const [severity, setSeverity] = useState<string>("all");

  if (loading || !data) return <Skeleton className="h-64 w-full" />;

  const agents = ["all", ...new Set(data.map((i) => i.agent))];
  const filtered = data.filter(
    (i) => (agent === "all" || i.agent === agent) && (severity === "all" || i.severity === severity),
  );
  const counts = {
    critical: data.filter((i) => i.severity === "critical").length,
    warning: data.filter((i) => i.severity === "warning").length,
    info: data.filter((i) => i.severity === "info").length,
  };

  return (
    <div className="space-y-6 fade-up">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Kpi label="Total insights" value={String(data.length)} accent="brand" icon={<IconSparkles width={18} height={18} />} />
        <Kpi label="Critical" value={String(counts.critical)} accent="rose" tone={counts.critical ? "crit" : "default"} />
        <Kpi label="Warnings" value={String(counts.warning)} accent="amber" tone={counts.warning ? "warn" : "default"} />
        <Kpi label="Info" value={String(counts.info)} accent="cyan" />
      </div>

      <Card>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs uppercase tracking-wide text-slate-500">Agent:</span>
          {agents.map((a) => (
            <button key={a} onClick={() => setAgent(a)}
              className={`rounded-full border px-3 py-1 text-xs capitalize transition ${agent === a ? "border-brand bg-brand/15 text-brand-soft" : "border-edge text-slate-400 hover:text-white"}`}>
              {a}
            </button>
          ))}
          <span className="ml-4 text-xs uppercase tracking-wide text-slate-500">Severity:</span>
          {["all", "critical", "warning", "info"].map((s) => (
            <button key={s} onClick={() => setSeverity(s)}
              className={`rounded-full border px-3 py-1 text-xs capitalize transition ${severity === s ? "border-brand bg-brand/15 text-brand-soft" : "border-edge text-slate-400 hover:text-white"}`}>
              {s}
            </button>
          ))}
        </div>
      </Card>

      <SectionTitle icon={<IconSparkles width={15} height={15} />} title={`Insights (${filtered.length})`} />
      {filtered.length === 0 ? (
        <EmptyState title="No insights match" hint="Run the agents or adjust the filters." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((i) => <InsightCard key={i.id} insight={i} />)}
        </div>
      )}
    </div>
  );
}
