"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api, setToken } from "@/lib/api";
import { IconBot, IconRocket, IconSparkles, IconTarget, IconWallet } from "@/components/icons";

const FEATURES = [
  { icon: IconWallet, text: "Finance CFO — net worth, cash flow & runway" },
  { icon: IconRocket, text: "Side-hustle revenue tracking & growth alerts" },
  { icon: IconTarget, text: "Goals with progress forecasting" },
  { icon: IconBot, text: "12 AI agents + a daily action plan" },
];

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("demo@agentos.ai");
  const [password, setPassword] = useState("demo12345");
  const [fullName, setFullName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const path = mode === "login" ? "/auth/login" : "/auth/signup";
      const body = mode === "login" ? { email, password } : { email, password, full_name: fullName || null };
      const res = await api.post<{ access_token: string }>(path, body);
      setToken(res.access_token);
      router.replace("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="grid min-h-screen lg:grid-cols-2">
      {/* Brand / marketing side */}
      <div className="relative hidden flex-col justify-between overflow-hidden border-r border-edge bg-gradient-to-br from-brand/15 via-ink to-cyan-500/10 p-12 lg:flex">
        <div className="flex items-center gap-2">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-brand to-cyan-500 text-white">
            <IconSparkles width={20} height={20} />
          </span>
          <span className="text-lg font-bold">
            Agent<span className="text-brand-soft">OS</span> AI
          </span>
        </div>

        <div>
          <h1 className="max-w-md text-4xl font-bold leading-tight">
            Your personal <span className="text-brand-soft">AI CEO, CFO</span> &amp; growth manager.
          </h1>
          <p className="mt-4 max-w-md text-slate-400">
            One dashboard. Twelve specialized agents. A single source of truth for your money, hustles,
            and goals — plus an AI-generated daily action plan.
          </p>
          <div className="mt-8 space-y-3">
            {FEATURES.map((f, i) => {
              const Icon = f.icon;
              return (
                <div key={i} className="flex items-center gap-3 text-sm text-slate-300">
                  <span className="grid h-8 w-8 place-items-center rounded-lg bg-white/5 text-brand-soft">
                    <Icon width={16} height={16} />
                  </span>
                  {f.text}
                </div>
              );
            })}
          </div>
        </div>

        <p className="text-xs text-slate-600">© 2026 AgentOS AI — built for digital entrepreneurs.</p>
      </div>

      {/* Form side */}
      <div className="grid place-items-center px-4 py-12">
        <div className="w-full max-w-sm">
          <div className="mb-6 text-center lg:hidden">
            <h1 className="text-2xl font-bold">
              Agent<span className="text-brand-soft">OS</span> AI
            </h1>
          </div>
          <h2 className="text-2xl font-bold">{mode === "login" ? "Welcome back" : "Create your account"}</h2>
          <p className="mt-1 text-sm text-slate-400">
            {mode === "login" ? "Log in to your operating system." : "Start running your business on autopilot."}
          </p>

          <form onSubmit={submit} className="mt-6 space-y-3">
            {mode === "signup" && (
              <input className="input" placeholder="Full name (optional)" value={fullName} onChange={(e) => setFullName(e.target.value)} />
            )}
            <input className="input" type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            <input className="input" type="password" placeholder="Password (min 8 chars)" value={password}
              onChange={(e) => setPassword(e.target.value)} required minLength={8} />
            {error && <p className="text-sm text-rose-400">{error}</p>}
            <button className="btn w-full bg-gradient-to-r from-brand to-cyan-500 hover:opacity-90" disabled={loading}>
              {loading ? "…" : mode === "login" ? "Log in" : "Create account"}
            </button>
          </form>

          <p className="mt-4 text-center text-sm text-slate-400">
            {mode === "login" ? "No account?" : "Have an account?"}{" "}
            <button className="font-medium text-brand-soft hover:underline"
              onClick={() => { setMode(mode === "login" ? "signup" : "login"); setError(null); }}>
              {mode === "login" ? "Sign up" : "Log in"}
            </button>
          </p>
          <p className="mt-4 rounded-lg border border-edge bg-panel/60 p-2 text-center text-xs text-slate-500">
            Demo: <span className="text-slate-300">demo@agentos.ai</span> / <span className="text-slate-300">demo12345</span>
          </p>
        </div>
      </div>
    </main>
  );
}
