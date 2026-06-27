import type { ReactNode } from "react";
import {
  IconBot,
  IconClipboard,
  IconCoins,
  IconGrad,
  IconHome,
  IconRocket,
  IconSparkles,
  IconTarget,
  IconWallet,
} from "@/components/icons";

export interface NavItem {
  href: string;
  label: string;
  icon: (p: { width?: number; height?: number }) => ReactNode;
  group: string;
  badge?: string;
}

export const NAV: NavItem[] = [
  { href: "/dashboard", label: "Overview", icon: IconHome, group: "Main" },
  { href: "/dashboard/finance", label: "Finance", icon: IconWallet, group: "Wealth" },
  { href: "/dashboard/investments", label: "Investments", icon: IconCoins, group: "Wealth", badge: "P2" },
  { href: "/dashboard/hustles", label: "Side Hustles", icon: IconRocket, group: "Growth" },
  { href: "/dashboard/goals", label: "Goals", icon: IconTarget, group: "Growth" },
  { href: "/dashboard/learning", label: "Learning", icon: IconGrad, group: "Growth", badge: "P2" },
  { href: "/dashboard/plan", label: "Daily Plan", icon: IconClipboard, group: "AI" },
  { href: "/dashboard/insights", label: "Insights", icon: IconSparkles, group: "AI" },
  { href: "/dashboard/agents", label: "Agents", icon: IconBot, group: "AI" },
];

export const NAV_GROUPS = ["Main", "Wealth", "Growth", "AI"];

export function titleFor(pathname: string): string {
  const exact = NAV.find((n) => n.href === pathname);
  return exact?.label ?? "Overview";
}
