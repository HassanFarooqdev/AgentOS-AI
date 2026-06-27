"""Side-hustle calculators (Agent 4): revenue-by-source + growth/RPM trends."""
from __future__ import annotations

from datetime import date, timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.models import Hustle, HustleMetric


def revenue_by_source(db: Session, user_id: str, days: int = 30) -> dict:
    since = date.today() - timedelta(days=days)
    hustles = db.execute(
        select(Hustle).where(Hustle.user_id == user_id)
    ).scalars().all()

    sources = []
    for h in hustles:
        rev = db.execute(
            select(HustleMetric.value).where(
                HustleMetric.hustle_id == h.id,
                HustleMetric.metric == "revenue",
                HustleMetric.recorded_at >= since,
            )
        ).scalars().all()
        sources.append({"hustle": h, "revenue": round(sum(float(v) for v in rev), 2)})

    total = round(sum(s["revenue"] for s in sources), 2)
    out_sources = [
        {
            "hustle_id": s["hustle"].id,
            "name": s["hustle"].name,
            "type": s["hustle"].type,
            "revenue": s["revenue"],
            "share_pct": round((s["revenue"] / total * 100) if total else 0, 1),
        }
        for s in sorted(sources, key=lambda s: s["revenue"], reverse=True)
    ]
    return {"total_revenue": total, "sources": out_sources}


def metric_trend(db: Session, hustle_id: str, metric: str, days: int = 60) -> dict | None:
    """Compare the latest vs. previous half-window to surface growth/decline."""
    since = date.today() - timedelta(days=days)
    rows = db.execute(
        select(HustleMetric.value, HustleMetric.recorded_at)
        .where(
            HustleMetric.hustle_id == hustle_id,
            HustleMetric.metric == metric,
            HustleMetric.recorded_at >= since,
        )
        .order_by(HustleMetric.recorded_at.asc())
    ).all()
    if len(rows) < 2:
        return None
    mid = len(rows) // 2
    first = sum(float(v) for v, _ in rows[:mid]) / max(mid, 1)
    second = sum(float(v) for v, _ in rows[mid:]) / max(len(rows) - mid, 1)
    change_pct = round(((second - first) / first * 100) if first else 0, 1)
    return {"metric": metric, "first_avg": round(first, 2), "recent_avg": round(second, 2),
            "change_pct": change_pct}
