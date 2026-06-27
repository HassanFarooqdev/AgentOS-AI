"""Goal agent (Agent 8). Progress %, ETAs and at-risk-deadline warnings."""
from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.agents.tools.goal_tools import compute_progress, forecast
from app.db.models import Goal

AGENT = "goal"


def run(db: Session, user_id: str) -> list[dict]:
    goals = db.execute(select(Goal).where(Goal.user_id == user_id)).scalars().all()
    insights: list[dict] = []

    for g in goals:
        progress = compute_progress(g)
        # keep stored progress fresh
        if g.progress != progress:
            g.progress = progress
        fc = forecast(g)
        sev = "info"
        if not fc["on_track"] and progress < 100:
            sev = "warning"
        unit = g.unit or ""
        insights.append({
            "agent": AGENT,
            "type": "recommendation" if sev == "warning" else "report",
            "severity": sev,
            "title": f"{g.title}: {progress}%",
            "body": (
                f"{progress}% toward {g.target_value or '?'} {unit}. {fc['message']}"
            ),
            "data": {
                "goal_id": g.id, "progress": progress,
                "on_track": fc["on_track"],
                "eta": fc["eta"].isoformat() if fc["eta"] else None,
            },
        })
    db.commit()
    return insights
