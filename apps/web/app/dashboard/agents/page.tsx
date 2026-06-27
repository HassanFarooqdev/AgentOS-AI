"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import { Card, SectionTitle, Spinner } from "@/components/ui";
import { IconBot, IconSparkles } from "@/components/icons";

interface AgentDef {
  key: string;
  name: string;
  owns: string;
  status: "active" | "phase2" | "phase3";
  emoji: string;
}

const AGENTS: AgentDef[] = [
  { key: "orchestrator", name: "CEO / Orchestrator", owns: "Coordination & daily action plan synthesis", status: "active", emoji: "🧠" },
  { key: "finance", name: "Finance (CFO)", owns: "Income, expenses, cash flow, runway", status: "active", emoji: "💰" },
  { key: "hustle", name: "Side Hustle", owns: "YouTube, freelance, agency revenue", status: "active", emoji: "🚀" },
  { key: "goal", name: "Goal", owns: "Financial, business & learning goals", status: "active", emoji: "🎯" },
  { key: "investment", name: "Investment", owns: "Stocks, crypto, ETFs, risk score", status: "phase2", emoji: "📈" },
  { key: "content", name: "Content Creation", owns: "Ideas, scripts, viral suggestions", status: "phase2", emoji: "🎬" },
  { key: "lead", name: "Lead Generation", owns: "Outreach, follow-ups, CRM", status: "phase2", emoji: "🤝" },
  { key: "learning", name: "Learning", owns: "Courses, skills, next-skill recs", status: "phase2", emoji: "🎓" },
  { key: "productivity", name: "Productivity", owns: "Tasks, projects, habits, streaks", status: "phase3", emoji: "✅" },
  { key: "forecast", name: "Forecast", owns: "Future income, growth, returns", status: "phase3", emoji: "🔮" },
  { key: "risk", name: "Risk", owns: "Overspending, burnout, bad bets", status: "phase3", emoji: "🛡️" },
  { key: "opportunity", name: "Opportunity", owns: "Trending niches, freelance demand", status: "phase3", emoji: "💡" },
];

const STATUS_BADGE: Record<string, { label: string; cls: string }> = {
  active: { label: "Active", cls: "bg-emerald-500/20 text-emerald-400" },
  phase2: { label: "Phase 2", cls: "bg-amber-500/20 text-amber-400" },
  phase3: { label: "Phase 3", cls: "bg-slate-600/40 text-slate-400" },
};

interface Msg {
  role: "user" | "ceo";
  text: string;
}

export default function AgentsPage() {
  const [msgs, setMsgs] = useState<Msg[]>([
    { role: "ceo", text: "Hi — I'm your CEO agent. Ask me anything about your finances, hustles or goals." },
  ]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);

  async function send() {
    const q = input.trim();
    if (!q) return;
    setInput("");
    setMsgs((m) => [...m, { role: "user", text: q }]);
    setBusy(true);
    try {
      const r = await api.post<{ answer: string }>("/agents/ceo/ask", { question: q });
      setMsgs((m) => [...m, { role: "ceo", text: r.answer }]);
    } catch (e) {
      setMsgs((m) => [...m, { role: "ceo", text: e instanceof Error ? e.message : "Failed" }]);
    } finally {
      setBusy(false);
    }
  }

  const active = AGENTS.filter((a) => a.status === "active").length;

  return (
    <div className="space-y-6 fade-up">
      <Card glow className="border-brand/30 bg-gradient-to-br from-brand/10 via-panel/80 to-cyan-500/5">
        <div className="flex items-center gap-3">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-brand to-cyan-500 text-white">
            <IconBot width={22} height={22} />
          </span>
          <div>
            <h2 className="text-xl font-bold">Agent roster</h2>
            <p className="text-sm text-slate-400">
              {active} of {AGENTS.length} agents active · MVP ships the CEO, Finance, Side-Hustle & Goal agents.
            </p>
          </div>
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* roster */}
        <div className="lg:col-span-2">
          <SectionTitle icon={<IconBot width={15} height={15} />} title="The 12 agents" />
          <div className="grid gap-4 sm:grid-cols-2">
            {AGENTS.map((a) => {
              const badge = STATUS_BADGE[a.status];
              return (
                <Card key={a.key} className={`${a.status === "active" ? "border-emerald-500/30" : ""} hover:-translate-y-0.5`}>
                  <div className="flex items-start justify-between">
                    <span className="text-2xl">{a.emoji}</span>
                    <span className={`badge ${badge.cls}`}>{badge.label}</span>
                  </div>
                  <h4 className="mt-2 font-semibold">{a.name}</h4>
                  <p className="mt-1 text-xs text-slate-400">{a.owns}</p>
                  {a.status === "active" && (
                    <div className="mt-3 flex items-center gap-1.5 text-[11px] text-emerald-400">
                      <span className="relative flex h-2 w-2">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                        <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
                      </span>
                      Running
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        </div>

        {/* CEO chat */}
        <div>
          <SectionTitle icon={<IconSparkles width={15} height={15} />} title="CEO chat" />
          <Card className="flex h-[560px] flex-col">
            <div className="flex-1 space-y-3 overflow-y-auto pr-1">
              {msgs.map((m, i) => (
                <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                  <div className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm ${
                    m.role === "user" ? "bg-brand text-white" : "border border-edge bg-ink/60 text-slate-200"
                  }`}>
                    {m.text}
                  </div>
                </div>
              ))}
              {busy && <div className="flex items-center gap-2 text-xs text-slate-500"><Spinner /> CEO is thinking…</div>}
            </div>
            <div className="mt-3 flex gap-2 border-t border-edge pt-3">
              <input className="input" placeholder="Ask the CEO agent…" value={input}
                onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send()} />
              <button className="btn" onClick={send} disabled={busy}>Send</button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
