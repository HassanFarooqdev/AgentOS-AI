"use client";

import { useState } from "react";
import {
  api,
  type Account,
  type FinanceSummary,
  type Transaction,
} from "@/lib/api";
import { useApi } from "@/lib/hooks";
import { money, shortDate } from "@/lib/format";
import { Badge, Card, EmptyState, Kpi, SectionTitle, Skeleton } from "@/components/ui";
import { CategoryBars, TrendArea } from "@/components/charts";
import { IconCoins, IconPlus, IconWallet } from "@/components/icons";

interface Data {
  summary: FinanceSummary;
  accounts: Account[];
  txns: Transaction[];
}
async function fetchData(): Promise<Data> {
  const [summary, accounts, txns] = await Promise.all([
    api.get<FinanceSummary>("/finance/summary"),
    api.get<Account[]>("/finance/accounts"),
    api.get<Transaction[]>("/finance/transactions"),
  ]);
  return { summary, accounts, txns };
}

const ACCOUNT_TYPES = ["checking", "savings", "credit", "cash"];

export default function FinancePage() {
  const { data, loading, refetch } = useApi(fetchData, []);
  const [showAcct, setShowAcct] = useState(false);
  const [showTxn, setShowTxn] = useState(false);

  if (loading || !data) {
    return (
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-28" />)}
      </div>
    );
  }

  const { summary, accounts, txns } = data;
  const cur = summary.currency;

  // expense categories
  const catMap = new Map<string, number>();
  for (const t of txns) if (t.amount < 0) catMap.set(t.category || "other", (catMap.get(t.category || "other") || 0) - t.amount);
  const categories = [...catMap.entries()].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);

  const sorted = [...txns].sort((a, b) => a.date.localeCompare(b.date));
  let cum = 0;
  const cf = sorted.map((t) => { cum += t.amount; return { label: shortDate(t.date), value: Math.round(cum) }; });

  return (
    <div className="space-y-6 fade-up">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Kpi label="Net worth" value={money(summary.net_worth, cur, true)} accent="brand" icon={<IconWallet width={18} height={18} />} />
        <Kpi label="Assets" value={money(summary.total_assets, cur, true)} accent="emerald" tone="ok" />
        <Kpi label="Liabilities" value={money(summary.total_liabilities, cur, true)} accent="rose" tone={summary.total_liabilities > 0 ? "crit" : "default"} />
        <Kpi label="Runway" value={summary.runway_months != null ? `${summary.runway_months} mo` : "—"} accent="amber"
          tone={summary.runway_months != null && summary.runway_months < 6 ? "warn" : "ok"} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <SectionTitle icon={<IconWallet width={15} height={15} />} title="Cash position over time" />
          <TrendArea data={cf} color="#22c55e" />
        </Card>
        <Card>
          <SectionTitle icon={<IconCoins width={15} height={15} />} title="Spending by category" />
          <CategoryBars data={categories} />
        </Card>
      </div>

      {/* Accounts */}
      <Card>
        <SectionTitle
          icon={<IconWallet width={15} height={15} />}
          title="Accounts"
          action={
            <button className="btn-ghost flex items-center gap-1" onClick={() => setShowAcct((s) => !s)}>
              <IconPlus width={14} height={14} /> Add account
            </button>
          }
        />
        {showAcct && <AccountForm onDone={() => { setShowAcct(false); refetch(); }} />}
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead><tr className="border-b border-edge">
              <th className="th">Name</th><th className="th">Type</th><th className="th">Provider</th><th className="th text-right">Balance</th>
            </tr></thead>
            <tbody>
              {accounts.length === 0 && <tr><td className="td text-slate-500" colSpan={4}>No accounts yet.</td></tr>}
              {accounts.map((a) => (
                <tr key={a.id} className="border-b border-edge/50 hover:bg-edge/20">
                  <td className="td font-medium">{a.name}</td>
                  <td className="td"><Badge tone={a.type === "credit" ? "crit" : "slate"}>{a.type}</Badge></td>
                  <td className="td text-slate-400">{a.provider || "manual"}</td>
                  <td className={`td text-right font-semibold tabular-nums ${a.type === "credit" ? "text-rose-400" : ""}`}>
                    {money(a.balance, a.currency)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Transactions */}
      <Card>
        <SectionTitle
          icon={<IconCoins width={15} height={15} />}
          title={`Transactions (${txns.length})`}
          action={
            <button className="btn-ghost flex items-center gap-1" onClick={() => setShowTxn((s) => !s)}>
              <IconPlus width={14} height={14} /> Add transaction
            </button>
          }
        />
        {showTxn && <TxnForm accounts={accounts} onDone={() => { setShowTxn(false); refetch(); }} />}
        <div className="max-h-[420px] overflow-auto">
          <table className="w-full">
            <thead className="sticky top-0 bg-panel"><tr className="border-b border-edge">
              <th className="th">Date</th><th className="th">Description</th><th className="th">Category</th><th className="th text-right">Amount</th>
            </tr></thead>
            <tbody>
              {txns.length === 0 && <tr><td className="td text-slate-500" colSpan={4}>No transactions.</td></tr>}
              {[...txns].sort((a, b) => b.date.localeCompare(a.date)).map((t) => (
                <tr key={t.id} className="border-b border-edge/50 hover:bg-edge/20">
                  <td className="td whitespace-nowrap text-slate-400">{shortDate(t.date)}</td>
                  <td className="td">{t.description || "—"}</td>
                  <td className="td"><Badge>{t.category || "uncategorized"}</Badge></td>
                  <td className={`td text-right font-semibold tabular-nums ${t.amount < 0 ? "text-rose-400" : "text-emerald-400"}`}>
                    {t.amount < 0 ? "-" : "+"}{money(Math.abs(t.amount), cur)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

function AccountForm({ onDone }: { onDone: () => void }) {
  const [name, setName] = useState("");
  const [type, setType] = useState("checking");
  const [balance, setBalance] = useState("");
  const [busy, setBusy] = useState(false);
  async function save() {
    if (!name) return;
    setBusy(true);
    try {
      await api.post("/finance/accounts", { name, type, balance: parseFloat(balance) || 0 });
      onDone();
    } finally { setBusy(false); }
  }
  return (
    <div className="mb-4 grid gap-2 rounded-xl border border-edge bg-ink/40 p-3 sm:grid-cols-4">
      <input className="input" placeholder="Account name" value={name} onChange={(e) => setName(e.target.value)} />
      <select className="input" value={type} onChange={(e) => setType(e.target.value)}>
        {ACCOUNT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
      </select>
      <input className="input" type="number" placeholder="Balance" value={balance} onChange={(e) => setBalance(e.target.value)} />
      <button className="btn" onClick={save} disabled={busy}>Save</button>
    </div>
  );
}

function TxnForm({ accounts, onDone }: { accounts: Account[]; onDone: () => void }) {
  const [desc, setDesc] = useState("");
  const [category, setCategory] = useState("");
  const [amount, setAmount] = useState("");
  const [accountId, setAccountId] = useState(accounts[0]?.id ?? "");
  const [busy, setBusy] = useState(false);
  async function save() {
    if (!amount) return;
    setBusy(true);
    try {
      await api.post("/finance/transactions", {
        account_id: accountId || null,
        amount: parseFloat(amount),
        category: category || null,
        description: desc || null,
        date: new Date().toISOString().slice(0, 10),
      });
      onDone();
    } finally { setBusy(false); }
  }
  return (
    <div className="mb-4 grid gap-2 rounded-xl border border-edge bg-ink/40 p-3 sm:grid-cols-5">
      <input className="input" placeholder="Description" value={desc} onChange={(e) => setDesc(e.target.value)} />
      <input className="input" placeholder="Category" value={category} onChange={(e) => setCategory(e.target.value)} />
      <input className="input" type="number" placeholder="Amount (− = expense)" value={amount} onChange={(e) => setAmount(e.target.value)} />
      <select className="input" value={accountId} onChange={(e) => setAccountId(e.target.value)}>
        <option value="">No account</option>
        {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
      </select>
      <button className="btn" onClick={save} disabled={busy}>Add</button>
    </div>
  );
}
