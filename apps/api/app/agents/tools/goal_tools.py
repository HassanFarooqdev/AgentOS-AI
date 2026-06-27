"""Goal calculators (Agent 8): progress %, ETA, on-track detection."""
from __future__ import annotations

from datetime import date

from app.db.models import Goal


def compute_progress(goal: Goal) -> int:
    if goal.target_value and float(goal.target_value) != 0:
        pct = float(goal.current_value) / float(goal.target_value) * 100
        return max(0, min(100, round(pct)))
    return goal.progress or 0


def forecast(goal: Goal) -> dict:
    """Linear ETA from creation pace; flags whether the deadline is achievable."""
    progress = compute_progress(goal)
    eta: date | None = None
    on_track = True
    message = ""

    created = goal.created_at.date() if goal.created_at else date.today()
    elapsed_days = max((date.today() - created).days, 1)

    if progress >= 100:
        message = "Goal complete — nice work."
    elif progress <= 0:
        message = "No progress recorded yet. Log a first data point to enable forecasting."
        on_track = goal.deadline is None or goal.deadline >= date.today()
    else:
        rate_per_day = progress / elapsed_days  # %/day
        remaining = 100 - progress
        days_left = remaining / rate_per_day if rate_per_day > 0 else None
        if days_left is not None:
            from datetime import timedelta

            eta = date.today() + timedelta(days=round(days_left))
            if goal.deadline:
                on_track = eta <= goal.deadline
                message = (
                    f"At the current pace you'll hit this around {eta.isoformat()}, "
                    + ("on time." if on_track else f"~{(eta - goal.deadline).days} days late.")
                )
            else:
                message = f"At the current pace you'll reach the target around {eta.isoformat()}."
    return {"goal_id": goal.id, "progress": progress, "on_track": on_track, "eta": eta,
            "message": message}
