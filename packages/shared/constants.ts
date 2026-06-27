// Shared TS constants between apps (§7). Keep cross-cutting enums/labels here.

export const AGENTS = [
  "orchestrator",
  "finance",
  "investment",
  "hustle",
  "content",
  "lead",
  "learning",
  "goal",
  "productivity",
  "forecast",
  "risk",
  "opportunity",
] as const;
export type AgentName = (typeof AGENTS)[number];

export const MVP_AGENTS: AgentName[] = ["finance", "hustle", "goal"];

export const PLANS = {
  free: { price: 0, agents: 3 },
  pro: { price: 16, agents: 12 },
  business: { price: 35, agents: 12 },
} as const;
