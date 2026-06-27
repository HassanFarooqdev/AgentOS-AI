"""Side-hustle agent (Agent 4). Revenue-by-source + growth/decline detection."""
from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.agents.tools.hustle_tools import metric_trend, revenue_by_source
from app.db.models import Hustle

AGENT = "hustle"


def run(db: Session, user_id: str) -> list[dict]:
    rev = revenue_by_source(db, user_id)
    insights: list[dict] = []

    if rev["total_revenue"] > 0:
        top = rev["sources"][0]
        concentration = top["share_pct"]
        body = (
            f"Total revenue (30d): ${rev['total_revenue']:.0f} across "
            f"{len(rev['sources'])} sources. Top source: {top['name']} "
            f"({top['share_pct']:.0f}%)."
        )
        sev = "info"
        if concentration >= 70 and len(rev["sources"]) > 1:
            sev = "warning"
            body += " Heavy concentration — diversify to reduce income risk."
        insights.append({
            "agent": AGENT, "type": "report", "severity": sev,
            "title": "Revenue by source", "body": body, "data": rev,
        })

    # Per-hustle growth/decline alerts (e.g. YouTube RPM drop — the §1 example).
    hustles = db.execute(select(Hustle).where(Hustle.user_id == user_id)).scalars().all()
    for h in hustles:
        for metric in ("rpm", "revenue", "subscribers", "followers", "views"):
            t = metric_trend(db, h.id, metric)
            if not t or abs(t["change_pct"]) < 15:
                continue
            direction = "up" if t["change_pct"] > 0 else "down"
            sev = "info" if t["change_pct"] > 0 else "warning"
            insights.append({
                "agent": AGENT, "type": "recommendation", "severity": sev,
                "title": f"{h.name}: {metric} {direction} {abs(t['change_pct']):.0f}%",
                "body": (
                    f"{h.name} {metric} moved from {t['first_avg']:.1f} to "
                    f"{t['recent_avg']:.1f} ({t['change_pct']:+.0f}%). "
                    + ("Double down while it's working."
                       if t["change_pct"] > 0
                       else "Investigate the drop and shift effort to a growing channel.")
                ),
                "data": {"hustle_id": h.id, **t},
            })
    return insights
