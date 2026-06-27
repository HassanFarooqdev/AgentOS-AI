"""Agent long-term memory (§12). pgvector in production; lightweight recency
recall locally so the project runs without a vector store.
"""
from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.models import AgentMemory


def remember(db: Session, user_id: str, agent: str, content: str, meta: dict | None = None) -> None:
    db.add(AgentMemory(user_id=user_id, agent=agent, content=content, meta=meta))
    db.commit()


def recall(db: Session, user_id: str, agent: str, limit: int = 5) -> list[str]:
    """Top-k recent memories for an agent.

    In production this becomes a pgvector cosine-similarity query
    (``ORDER BY embedding <=> :query_embedding``). Locally we return the most
    recent entries, which is sufficient for the MVP reasoning loop.
    """
    rows = db.execute(
        select(AgentMemory.content)
        .where(AgentMemory.user_id == user_id, AgentMemory.agent == agent)
        .order_by(AgentMemory.created_at.desc())
        .limit(limit)
    ).scalars().all()
    return list(rows)
