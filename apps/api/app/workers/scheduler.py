"""Scheduler entrypoint (§6). For the MVP this can be triggered by an external
cron (Railway/Render scheduled job) hitting nightly_agent_run; in Phase 2 it
becomes an Arq cron worker backed by Upstash Redis."""
from __future__ import annotations

from app.workers.tasks import nightly_agent_run

if __name__ == "__main__":
    count = nightly_agent_run()
    print(f"Nightly run complete for {count} user(s).")
