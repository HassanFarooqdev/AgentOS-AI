"use client";

import { useState } from "react";
import { api, type Goal, type GoalForecast } from "@/lib/api";
import { useApi } from "@/lib/hooks";
import { money } from "@/lib/format";
import { Badge, Card, EmptyState, Kpi, ProgressRing, SectionTitle, Skeleton } from "@/components/ui";
import { IconPlus, IconTarget } from "@/components/icons";

interface Data {
  goals: Goal[];
  forecasts: Record<string, GoalForecast>;
}
async function fetchData(): Promise<Data> {
  const goals = await api.get<Goal[]>("/goals");
  const fcs = await Promise.all(goals.map((g) => api.get<GoalForecast>(`/goals/${g.id}/forecast`)));
  const forecasts: Record<string, GoalForecast> = {};
  goals.forEach((g, i) => (forecasts[g.id] = fcs[i]));
  return { goals, forecasts };
}

const CATS = ["financial", "business", "learning"];
const CAT_TONE: Record<string, string> = { financial: "ok", business: "brand", learning: "warn" };

export default function GoalsPage() {
  const { data, loading, refetch } = useApi(fetchData, []);
  const [showAdd, setShowAdd] = useState(false);

  if (loading || !data) return <Skeleton className="h-64 w-full" />;
  const { goals, forecasts } = data;

  const onTrack = goals.filter((g) => forecasts[g.id]?.on_track).length;
  const avg = goals.length ? Math.round(goals.reduce((s, g) => s + g.progress, 0) / goals.length) : 0;

  return (
    <div className="space-y-6 fade-up">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Kpi label="Total goals" value={String(goals.length)} accent="brand" icon={<IconTarget width={18} height={18} />} />
        <Kpi label="On track" value={`${onTrack}/${goals.length}`} accent="emerald" tone="ok" />
        <Kpi label="At risk" value={String(goals.length - onTrack)} accent="rose" tone={goals.length - onTrack > 0 ? "warn" : "default"} />
        <Kpi label="Avg progress" value={`${avg}%`} accent="amber" />
      </div>

      <SectionTitle
        icon={<IconTarget width={15} height={15} />}
        title="Goals"
        action={<button className="btn-ghost flex items-center gap-1" onClick={() => setShowAdd((s) => !s)}><IconPlus width={14} height={14} /> Add goal</button>}
      />
      {showAdd && <GoalForm onDone={() => { setShowAdd(false); refetch(); }} />}

      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        {goals.length === 0 && <EmptyState title="No goals yet" hint="Set a financial, business or learning goal." />}
        {goals.map((g) => {
          const fc = forecasts[g.id];
          return (
            <Card key={g.id} className={fc && !fc.on_track ? "border-amber-500/40" : ""}>
              <div className="flex items-start gap-4">
                <ProgressRing value={g.progress} />
                <div className="min-w-0 flex-1">
                  <Badge tone={CAT_TONE[g.category] ?? "slate"}>{g.category}</Badge>
                  <h4 className="mt-1 font-semibold leading-snug">{g.title}</h4>
                  <p className="mt-1 text-sm text-slate-400">
                    {money(g.current_value, "USD", true).replace("$", g.unit === "USD" ? "$" : "")}
                    {g.unit && g.unit !== "USD" ? ` ${g.unit}` : ""} / {g.target_value ?? "?"}{g.unit && g.unit !== "USD" ? ` ${g.unit}` : ""}
                  </p>
                  {fc && (
                    <p className={`mt-2 text-xs ${fc.on_track ? "text-emerald-400" : "text-amber-400"}`}>
                      {fc.on_track ? "● On track" : "▲ At risk"}{fc.eta ? ` · ETA ${fc.eta}` : ""}
                    </p>
                  )}
                </div>
              </div>
              <p className="mt-3 border-t border-edge pt-3 text-xs text-slate-400">{fc?.message}</p>
              <UpdateForm goal={g} onDone={refetch} />
            </Card>
          );
        })}
      </div>
    </div>
  );
}

function GoalForm({ onDone }: { onDone: () => void }) {
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("financial");
  const [target, setTarget] = useState("");
  const [current, setCurrent] = useState("");
  const [unit, setUnit] = useState("USD");
  const [busy, setBusy] = useState(false);
  async function save() {
    if (!title) return;
    setBusy(true);
    try {
      await api.post("/goals", {
        title, category, unit,
        target_value: parseFloat(target) || null,
        current_value: parseFloat(current) || 0,
      });
      onDone();
    } finally { setBusy(false); }
  }
  return (
    <div className="grid gap-2 rounded-xl border border-edge bg-ink/40 p-3 sm:grid-cols-6">
      <input className="input sm:col-span-2" placeholder="Goal title" value={title} onChange={(e) => setTitle(e.target.value)} />
      <select className="input" value={category} onChange={(e) => setCategory(e.target.value)}>
        {CATS.map((c) => <option key={c} value={c}>{c}</option>)}
      </select>
      <input className="input" type="number" placeholder="Current" value={current} onChange={(e) => setCurrent(e.target.value)} />
      <input className="input" type="number" placeholder="Target" value={target} onChange={(e) => setTarget(e.target.value)} />
      <button className="btn" onClick={save} disabled={busy}>Create</button>
    </div>
  );
}

function UpdateForm({ goal, onDone }: { goal: Goal; onDone: () => void }) {
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  async function save() {
    if (!value) return;
    setBusy(true);
    try { await api.patch(`/goals/${goal.id}`, { current_value: parseFloat(value) }); setValue(""); onDone(); }
    finally { setBusy(false); }
  }
  return (
    <div className="mt-3 flex gap-2">
      <input className="input" type="number" placeholder={`Update current (${goal.current_value})`} value={value} onChange={(e) => setValue(e.target.value)} />
      <button className="btn-ghost" onClick={save} disabled={busy}>Update</button>
    </div>
  );
}
