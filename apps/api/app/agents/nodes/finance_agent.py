"""Finance / CFO agent (Agent 2). Produces a monthly report + spending/runway
alerts. Narrative comes from the LLM when available, else a rule-based summary.
"""
from __future__ import annotations

from sqlalchemy.orm import Session

from app.agents.llm_router import complete
from app.agents.memory import recall
from app.agents.tools.finance_tools import compute_summary

AGENT = "finance"
SYSTEM = (
    "You are the CFO agent in a multi-agent system for a digital entrepreneur. "
    "Given finance metrics, write a concise (2-3 sentence) report highlighting "
    "cash flow, runway and the single most important action. Be direct."
)


def run(db: Session, user_id: str) -> list[dict]:
    s = compute_summary(db, user_id)
    insights: list[dict] = []
    cur = s["currency"]

    # ── Alerts (rule-based, always reliable) ──
    if s["monthly_cash_flow"] < 0:
        insights.append({
            "agent": AGENT, "type": "alert", "severity": "warning",
            "title": "Negative cash flow this month",
            "body": (
                f"You spent {cur} {s['monthly_expenses']:.0f} against "
                f"{cur} {s['monthly_income']:.0f} income — a "
                f"{cur} {abs(s['monthly_cash_flow']):.0f} shortfall. Trim discretionary "
                "spend or push income this week."
            ),
            "data": s,
        })
    if s["runway_months"] is not None and s["runway_months"] < 6:
        sev = "critical" if s["runway_months"] < 3 else "warning"
        insights.append({
            "agent": AGENT, "type": "alert", "severity": sev,
            "title": f"Runway is {s['runway_months']} months",
            "body": (
                f"At ~{cur} {s['avg_monthly_expenses']:.0f}/mo expenses your cash covers "
                f"{s['runway_months']} months. Build toward a 6-month buffer."
            ),
            "data": s,
        })

    # ── Monthly report (LLM narrative, with deterministic fallback) ──
    memo = recall(db, user_id, AGENT)
    user_msg = (
        f"Metrics: net worth {cur} {s['net_worth']:.0f}, monthly income {cur} "
        f"{s['monthly_income']:.0f}, monthly expenses {cur} {s['monthly_expenses']:.0f}, "
        f"cash flow {cur} {s['monthly_cash_flow']:.0f}, runway {s['runway_months']} months."
        + (f" Prior notes: {memo[0]}" if memo else "")
    )
    body = complete(db=db, user_id=user_id, agent=AGENT, system=SYSTEM, user=user_msg)
    if not body:
        trend = "positive" if s["monthly_cash_flow"] >= 0 else "negative"
        body = (
            f"Net worth is {cur} {s['net_worth']:.0f} with {trend} monthly cash flow of "
            f"{cur} {s['monthly_cash_flow']:.0f}. Runway: "
            f"{s['runway_months']} months. "
            + ("Keep directing surplus to savings/investing."
               if s["monthly_cash_flow"] >= 0
               else "Priority: close the cash-flow gap before it eats your buffer.")
        )

    insights.append({
        "agent": AGENT, "type": "report", "severity": "info",
        "title": "Monthly finance report", "body": body, "data": s,
    })
    return insights
