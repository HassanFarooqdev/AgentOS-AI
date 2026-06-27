"use client";

// Thin API client for the FastAPI backend (BFF-lite; MVP keeps the JWT in
// localStorage). Swap for httpOnly-cookie auth before production.

export const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/v1";

const TOKEN_KEY = "agentos_token";

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}
export function setToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
}
export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers ?? {}),
    },
    cache: "no-store",
  });
  if (!res.ok) {
    let detail = res.statusText;
    try {
      detail = (await res.json()).detail ?? detail;
    } catch {
      /* ignore */
    }
    throw new Error(typeof detail === "string" ? detail : "Request failed");
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

export const api = {
  get: <T>(p: string) => request<T>(p),
  post: <T>(p: string, body?: unknown) =>
    request<T>(p, { method: "POST", body: JSON.stringify(body ?? {}) }),
  patch: <T>(p: string, body?: unknown) =>
    request<T>(p, { method: "PATCH", body: JSON.stringify(body ?? {}) }),
};

// ── Domain types (mirror the backend Pydantic schemas) ──
export interface User {
  id: string;
  email: string;
  full_name: string | null;
  plan: string;
  timezone: string;
  created_at: string;
}

export interface FinanceSummary {
  net_worth: number;
  total_assets: number;
  total_liabilities: number;
  monthly_income: number;
  monthly_expenses: number;
  monthly_cash_flow: number;
  avg_monthly_expenses: number;
  runway_months: number | null;
  currency: string;
}

export interface Account {
  id: string;
  name: string;
  type: string;
  provider: string | null;
  balance: number;
  currency: string;
  updated_at: string;
}

export interface Transaction {
  id: string;
  account_id: string | null;
  amount: number;
  category: string | null;
  description: string | null;
  date: string;
  source: string;
}

export interface RevenueSource {
  hustle_id: string;
  name: string;
  type: string;
  revenue: number;
  share_pct: number;
}
export interface RevenueDashboard {
  total_revenue: number;
  sources: RevenueSource[];
}

export interface Hustle {
  id: string;
  name: string;
  type: string;
  platform_account_id: string | null;
  created_at: string;
}
export interface HustleMetric {
  id: string;
  hustle_id: string;
  metric: string;
  value: number;
  recorded_at: string;
}

export interface Goal {
  id: string;
  title: string;
  category: string;
  target_value: number | null;
  current_value: number;
  unit: string | null;
  deadline: string | null;
  progress: number;
}
export interface GoalForecast {
  goal_id: string;
  progress: number;
  on_track: boolean;
  eta: string | null;
  message: string;
}

export interface Insight {
  id: string;
  agent: string;
  type: string;
  title: string;
  body: string;
  severity: "info" | "warning" | "critical";
  data: Record<string, unknown> | null;
  created_at: string;
}

export interface FocusItem {
  title: string;
  why: string;
  agent: string;
}
export interface DailyPlan {
  id: string;
  plan_date: string;
  summary: string | null;
  focus_items: FocusItem[];
  avoid_items: string[] | null;
}
