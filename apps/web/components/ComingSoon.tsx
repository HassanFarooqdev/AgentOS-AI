"use client";

import type { ReactNode } from "react";
import { Card } from "@/components/ui";
import { Badge } from "@/components/ui";

export default function ComingSoon({
  icon,
  title,
  tagline,
  phase,
  features,
}: {
  icon: ReactNode;
  title: string;
  tagline: string;
  phase: string;
  features: string[];
}) {
  return (
    <div className="space-y-6 fade-up">
      <Card glow className="border-brand/30 bg-gradient-to-br from-brand/10 via-panel/80 to-cyan-500/5">
        <div className="flex items-center gap-4">
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-brand to-cyan-500 text-white">
            {icon}
          </span>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold">{title}</h2>
              <Badge tone="warn">{phase}</Badge>
            </div>
            <p className="text-sm text-slate-400">{tagline}</p>
          </div>
        </div>
      </Card>

      <Card>
        <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-slate-400">Planned capabilities</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          {features.map((f, i) => (
            <div key={i} className="flex items-start gap-3 rounded-xl border border-edge bg-ink/40 p-3">
              <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-brand/20 text-[10px] font-bold text-brand-soft">
                {i + 1}
              </span>
              <p className="text-sm text-slate-300">{f}</p>
            </div>
          ))}
        </div>
        <p className="mt-5 rounded-xl border border-dashed border-edge p-4 text-center text-sm text-slate-500">
          This agent is scaffolded in the backend (<code className="text-slate-400">app/agents/nodes/</code>) and
          ships in {phase}. The data model and routing are already wired.
        </p>
      </Card>
    </div>
  );
}
