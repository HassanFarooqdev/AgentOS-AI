"""Background jobs (§5). MVP uses FastAPI BackgroundTasks; this module is the
seam for Arq/Celery + Upstash Redis later (scheduled nightly agent runs)."""
from __future__ import annotations

from sqlalchemy import select

from app.agents.graph import run_graph
from app.db.models import User
from app.db.session import SessionLocal


def nightly_agent_run() -> int:
    """Run the agent graph for every user — invoked by the scheduler.
    Returns the number of users processed."""
    db = SessionLocal()
    try:
        user_ids = db.execute(select(User.id)).scalars().all()
        for uid in user_ids:
            run_graph(db, uid, "Nightly scheduled run — refresh insights and daily plan.")
        return len(user_ids)
    finally:
        db.close()


# Arq worker settings (uncomment once Redis is configured):
# class WorkerSettings:
#     functions = [nightly_agent_run]
#     cron_jobs = [cron(nightly_agent_run, hour=5, minute=0)]
