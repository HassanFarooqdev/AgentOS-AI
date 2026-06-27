"""Billing (§14) — Paddle / Lemon Squeezy (Merchant of Record).

Phase-1 stub: checkout-session creation and webhook signature verification are
implemented here when keys are configured. The free/Pro gating already lives in
the agents router (free-tier AI-action cap)."""
from __future__ import annotations

PLANS = {
    "free": {"price_usd": 0, "agents": 3, "daily_ai_action_cap": 10},
    "pro": {"price_usd": 16, "agents": 12, "daily_ai_action_cap": None},
    "business": {"price_usd": 35, "agents": 12, "daily_ai_action_cap": None, "team_seats": True},
}
