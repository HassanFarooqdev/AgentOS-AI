"use client";

import type { ReactNode } from "react";
import type { Insight } from "@/lib/api";
import { pct } from "@/lib/format";
import { IconTrendDown, IconTrendUp } from "@/components/icons";

export function Card({
  children,
  className = "",
  glow = false,
}: {
  children: ReactNode;
  className?: string;
  glow?: boolean;
}) {
  return (
    <div
      className={`rounded-2xl border border-edge bg-panel/80 p-5 shadow-lg shadow-black/20 backdrop-blur transition ${
        glow ? "ring-1 ring-brand/30" : ""
      } ${className}`}
    >
      {children}
    </div>
  );
}

export function SectionTitle({
  icon,
  title,
  action,
}: {
  icon?: ReactNode;
  title: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-3 flex items-center justify-between">
      <h3 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-slate-400">
        {icon}
        {title}
      </h3>
      {action}
    </div>
  );
}

export function Kpi({
  label,
  value,
  sub,
  icon,
  tone = "default",
  delta,
  accent = "brand",
}: {
  label: string;
  value: string;
  sub?: string;
  icon?: ReactNode;
  tone?: "default" | "ok" | "warn" | "crit";
  delta?: number;
  accent?: "brand" | "emerald" | "amber" | "rose" | "cyan";
}) {
  const valueTone =
    tone === "ok" ? "text-ok" : tone === "warn" ? "text-warn" : tone === "crit" ? "text-crit" : "text-white";
  const accentBg = {
    brand: "bg-brand/15 text-brand-soft",
    emerald: "bg-emerald-500/15 text-emerald-400",
    amber: "bg-amber-500/15 text-amber-400",
    rose: "bg-rose-500/15 text-rose-400",
    cyan: "bg-cyan-500/15 text-cyan-400",
  }[accent];
  return (
    <Card className="group hover:-translate-y-0.5 hover:border-brand/40">
      <div className="flex items-start justify-between">
        <p className="text-xs uppercase tracking-wide text-slate-400">{label}</p>
        {icon && <span className={`grid h-9 w-9 place-items-center rounded-xl ${accentBg}`}>{icon}</span>}
      </div>
      <p className={`mt-2 text-2xl font-bold tabular-nums ${valueTone}`}>{value}</p>
      <div className="mt-1 flex items-center gap-2">
        {delta != null && (
          <span
            className={`inline-flex items-center gap-0.5 text-xs font-semibold ${
              delta >= 0 ? "text-ok" : "text-crit"
            }`}
          >
            {delta >= 0 ? <IconTrendUp width={13} height={13} /> : <IconTrendDown width={13} height={13} />}
            {pct(delta)}
          </span>
        )}
        {sub && <span className="text-xs text-slate-500">{sub}</span>}
      </div>
    </Card>
  );
}

export function ProgressBar({ value, accent = "bg-brand" }: { value: number; accent?: string }) {
  const v = Math.max(0, Math.min(100, value));
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-edge">
      <div className={`h-full rounded-full ${accent} transition-all`} style={{ width: `${v}%` }} />
    </div>
  );
}

export function ProgressRing({
  value,
  size = 88,
  stroke = 9,
  label,
}: {
  value: number;
  size?: number;
  stroke?: number;
  label?: string;
}) {
  const v = Math.max(0, Math.min(100, value));
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const dash = (v / 100) * c;
  const color = v >= 75 ? "#22c55e" : v >= 40 ? "#6366f1" : "#f59e0b";
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="#1f2937" strokeWidth={stroke} fill="none" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${dash} ${c}`}
          className="transition-all duration-700"
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center">
        <span className="text-lg font-bold tabular-nums">{v}%</span>
      </div>
      {label && <p className="mt-1 text-center text-xs text-slate-400">{label}</p>}
    </div>
  );
}

export function SeverityBadge({ severity }: { severity: Insight["severity"] }) {
  const map = {
    info: "bg-brand/20 text-brand-soft",
    warning: "bg-amber-500/20 text-amber-400",
    critical: "bg-rose-500/20 text-rose-400",
  } as const;
  return <span className={`badge ${map[severity]}`}>{severity}</span>;
}

const AGENT_DOT: Record<string, string> = {
  finance: "bg-emerald-400",
  hustle: "bg-cyan-400",
  goal: "bg-violet-400",
  orchestrator: "bg-brand-soft",
};

export function InsightCard({ insight }: { insight: Insight }) {
  const border =
    insight.severity === "critical"
      ? "border-rose-500/40"
      : insight.severity === "warning"
        ? "border-amber-500/40"
        : "border-edge";
  return (
    <Card className={`${border} hover:-translate-y-0.5`}>
      <div className="flex items-start justify-between gap-3">
        <h4 className="font-semibold leading-snug">{insight.title}</h4>
        <SeverityBadge severity={insight.severity} />
      </div>
      <p className="mt-2 text-sm text-slate-300">{insight.body}</p>
      <p className="mt-3 flex items-center gap-1.5 text-xs uppercase tracking-wide text-slate-500">
        <span className={`h-1.5 w-1.5 rounded-full ${AGENT_DOT[insight.agent] ?? "bg-slate-500"}`} />
        {insight.agent} · {insight.type}
      </p>
    </Card>
  );
}

export function Badge({ children, tone = "slate" }: { children: ReactNode; tone?: string }) {
  const map: Record<string, string> = {
    slate: "bg-slate-700/60 text-slate-300",
    brand: "bg-brand/20 text-brand-soft",
    ok: "bg-emerald-500/20 text-emerald-400",
    warn: "bg-amber-500/20 text-amber-400",
    crit: "bg-rose-500/20 text-rose-400",
  };
  return <span className={`badge ${map[tone]}`}>{children}</span>;
}

export function Spinner() {
  return (
    <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-slate-500 border-t-brand-soft" />
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-lg bg-edge/60 ${className}`} />;
}

export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="rounded-xl border border-dashed border-edge p-8 text-center">
      <p className="text-sm text-slate-400">{title}</p>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}
