"use client";

import { useState } from "react";
import {
  api,
  type Hustle,
  type HustleMetric,
  type RevenueDashboard,
} from "@/lib/api";
import { useApi } from "@/lib/hooks";
import { money, pct, shortDate } from "@/lib/format";
import { Badge, Card, EmptyState, Kpi, SectionTitle, Skeleton } from "@/components/ui";
import { Donut, MultiLine } from "@/components/charts";
import { IconPlus, IconRocket, IconTrendDown, IconTrendUp } from "@/components/icons";

interface Data {
  hustles: Hustle[];
  revenue: RevenueDashboard;
  metrics: Record<string, HustleMetric[]>;
}
async function fetchData(): Promise<Data> {
  const [hustles, revenue] = await Promise.all([
    api.get<Hustle[]>("/hustles"),
    api.get<RevenueDashboard>("/hustles/revenue"),
  ]);
  const metricsArr = await Promise.all(hustles.map((h) => api.get<HustleMetric[]>(`/hustles/${h.id}/metrics`)));
  const metrics: Record<string, HustleMetric[]> = {};
  hustles.forEach((h, i) => (metrics[h.id] = metricsArr[i]));
  return { hustles, revenue, metrics };
}

const HUSTLE_TYPES = ["youtube", "tiktok", "freelance", "agency"];

function trend(metrics: HustleMetric[], key: string): number | null {
  const rows = metrics.filter((m) => m.metric === key).sort((a, b) => a.recorded_at.localeCompare(b.recorded_at));
  if (rows.length < 2) return null;
  const mid = Math.floor(rows.length / 2);
  const first = rows.slice(0, mid).reduce((s, r) => s + r.value, 0) / mid;
  const second = rows.slice(mid).reduce((s, r) => s + r.value, 0) / (rows.length - mid);
  return first ? ((second - first) / first) * 100 : null;
}

export default function HustlesPage() {
  const { data, loading, refetch } = useApi(fetchData, []);
  const [showAdd, setShowAdd] = useState(false);

  if (loading || !data) return <Skeleton className="h-64 w-full" />;

  const { hustles, revenue, metrics } = data;
  const totalRpmTrend = hustles.length
    ? hustles.map((h) => trend(metrics[h.id], "rpm")).filter((v): v is number => v != null)
    : [];
  const avgRpmTrend = totalRpmTrend.length ? totalRpmTrend.reduce((a, b) => a + b, 0) / totalRpmTrend.length : null;

  return (
    <div className="space-y-6 fade-up">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Kpi label="Total revenue (30d)" value={money(revenue.total_revenue, "USD", true)} accent="cyan" icon={<IconRocket width={18} height={18} />} />
        <Kpi label="Active hustles" value={String(hustles.length)} accent="brand" />
        <Kpi label="Top source share" value={revenue.sources[0] ? `${revenue.sources[0].share_pct}%` : "—"} accent="amber"
          sub={revenue.sources[0]?.name} />
        <Kpi label="Avg RPM trend" value={avgRpmTrend != null ? pct(avgRpmTrend) : "—"} accent={avgRpmTrend != null && avgRpmTrend < 0 ? "rose" : "emerald"}
          tone={avgRpmTrend != null && avgRpmTrend < 0 ? "crit" : "ok"} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <SectionTitle icon={<IconRocket width={15} height={15} />} title="Revenue mix" />
          <Donut data={revenue.sources.map((s) => ({ name: s.name, value: s.revenue }))} />
        </Card>
        <Card className="lg:col-span-2">
          <SectionTitle title="Source breakdown" />
          <div className="space-y-3">
            {revenue.sources.length === 0 && <EmptyState title="No revenue recorded yet" />}
            {revenue.sources.map((s, i) => (
              <div key={s.hustle_id} className="flex items-center gap-3">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: ["#6366f1", "#22c55e", "#f59e0b", "#ef4444", "#06b6d4"][i % 5] }} />
                <span className="w-40 truncate text-sm">{s.name}</span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-edge">
                  <div className="h-full rounded-full bg-brand" style={{ width: `${s.share_pct}%` }} />
                </div>
                <span className="w-24 text-right text-sm font-semibold tabular-nums">{money(s.revenue)}</span>
                <span className="w-12 text-right text-xs text-slate-500">{s.share_pct}%</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <SectionTitle
        icon={<IconRocket width={15} height={15} />}
        title="Your hustles"
        action={<button className="btn-ghost flex items-center gap-1" onClick={() => setShowAdd((s) => !s)}><IconPlus width={14} height={14} /> Add hustle</button>}
      />
      {showAdd && <HustleForm onDone={() => { setShowAdd(false); refetch(); }} />}

      <div className="grid gap-6 lg:grid-cols-2">
        {hustles.length === 0 && <EmptyState title="No hustles yet" hint="Add YouTube, freelance, agency or TikTok." />}
        {hustles.map((h) => {
          const ms = metrics[h.id] || [];
          const dates = [...new Set(ms.map((m) => m.recorded_at))].sort();
          const chartData = dates.map((d) => {
            const row: Record<string, unknown> = { label: shortDate(d) };
            for (const m of ms.filter((x) => x.recorded_at === d)) row[m.metric] = m.value;
            return row;
          });
          const present = [...new Set(ms.map((m) => m.metric))];
          const lineDefs = [
            { key: "revenue", color: "#22c55e", name: "Revenue" },
            { key: "rpm", color: "#f59e0b", name: "RPM" },
            { key: "subscribers", color: "#6366f1", name: "Subs" },
            { key: "views", color: "#06b6d4", name: "Views" },
            { key: "followers", color: "#a855f7", name: "Followers" },
          ].filter((l) => present.includes(l.key));
          const revTrend = trend(ms, "revenue");

          return (
            <Card key={h.id}>
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <h4 className="font-semibold">{h.name}</h4>
                  <Badge tone="brand">{h.type}</Badge>
                </div>
                {revTrend != null && (
                  <span className={`flex items-center gap-1 text-sm font-semibold ${revTrend < 0 ? "text-rose-400" : "text-emerald-400"}`}>
                    {revTrend < 0 ? <IconTrendDown width={15} height={15} /> : <IconTrendUp width={15} height={15} />}
                    {pct(revTrend)} rev
                  </span>
                )}
              </div>
              {chartData.length ? (
                <MultiLine data={chartData} lines={lineDefs} height={200} />
              ) : (
                <EmptyState title="No metrics yet" />
              )}
              <MetricForm hustleId={h.id} onDone={refetch} />
            </Card>
          );
        })}
      </div>
    </div>
  );
}

function HustleForm({ onDone }: { onDone: () => void }) {
  const [name, setName] = useState("");
  const [type, setType] = useState("youtube");
  const [busy, setBusy] = useState(false);
  async function save() {
    if (!name) return;
    setBusy(true);
    try { await api.post("/hustles", { name, type }); onDone(); } finally { setBusy(false); }
  }
  return (
    <div className="grid gap-2 rounded-xl border border-edge bg-ink/40 p-3 sm:grid-cols-3">
      <input className="input" placeholder="Hustle name" value={name} onChange={(e) => setName(e.target.value)} />
      <select className="input" value={type} onChange={(e) => setType(e.target.value)}>
        {HUSTLE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
      </select>
      <button className="btn" onClick={save} disabled={busy}>Create</button>
    </div>
  );
}

function MetricForm({ hustleId, onDone }: { hustleId: string; onDone: () => void }) {
  const [metric, setMetric] = useState("revenue");
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  async function save() {
    if (!value) return;
    setBusy(true);
    try {
      await api.post(`/hustles/${hustleId}/metrics`, {
        metric, value: parseFloat(value), recorded_at: new Date().toISOString().slice(0, 10),
      });
      setValue("");
      onDone();
    } finally { setBusy(false); }
  }
  return (
    <div className="mt-3 flex gap-2 border-t border-edge pt-3">
      <select className="input max-w-[140px]" value={metric} onChange={(e) => setMetric(e.target.value)}>
        {["revenue", "rpm", "subscribers", "views", "followers"].map((m) => <option key={m} value={m}>{m}</option>)}
      </select>
      <input className="input" type="number" placeholder="Log a value for today" value={value} onChange={(e) => setValue(e.target.value)} />
      <button className="btn-ghost" onClick={save} disabled={busy}>Log</button>
    </div>
  );
}
