"""Productivity agent — registered Phase 2/3 stub (see PROJECT.md §15). Returns no
insights until its domain logic + tools are implemented. Wired into the graph
so adding behaviour is a one-function change."""
from __future__ import annotations

from sqlalchemy.orm import Session

AGENT = "productivity"


def run(db: Session, user_id: str) -> list[dict]:
    return []
