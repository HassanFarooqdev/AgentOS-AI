"""The orchestration graph (§12).

This mirrors the LangGraph hierarchical-orchestrator pattern: the orchestrator
fans out to specialist nodes, collects their structured insights, then
synthesizes the daily plan. It's implemented as a dependency-free runner so the
project executes out of the box; swap in `langgraph.StateGraph` later without
changing the node signatures (each node is `run(db, user_id) -> list[dict]`).
"""
from __future__ import annotations

from datetime import date
from typing import Callable, TypedDict

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.agents import orchestrator
from app.agents.nodes import (
    content_agent,
    finance_agent,
    forecast_agent,
    goal_agent,
    hustle_agent,
    investment_agent,
    lead_agent,
    learning_agent,
    opportunity_agent,
    productivity_agent,
    risk_agent,
)
from app.db.models import AgentInsight, DailyPlan

# Registry of all specialist nodes (the 11 specialists; CEO is the orchestrator).
NODES: dict[str, Callable[[Session, str], list[dict]]] = {
    "finance": finance_agent.run,
    "hustle": hustle_agent.run,
    "goal": goal_agent.run,
    "investment": investment_agent.run,
    "content": content_agent.run,
    "lead": lead_agent.run,
    "learning": learning_agent.run,
    "productivity": productivity_agent.run,
    "forecast": forecast_agent.run,
    "risk": risk_agent.run,
    "opportunity": opportunity_agent.run,
}

# MVP default fan-out (Phase 1 agents).
MVP_AGENTS = ["finance", "hustle", "goal"]


class AgentState(TypedDict, total=False):
    user_id: str
    request: str
    agent_outputs: list[dict]
    daily_plan: dict


def route_to_agents(requested: list[str] | None) -> list[str]:
    """Orchestrator routing: honor an explicit list, else run the MVP set."""
    if not requested:
        return MVP_AGENTS
    return [a for a in requested if a in NODES]


def run_graph(
    db: Session, user_id: str, request: str, agents: list[str] | None = None
) -> tuple[list[AgentInsight], DailyPlan]:
    """Execute the graph: specialists -> orchestrator. Persists insights + plan."""
    selected = route_to_agents(agents)

    outputs: list[dict] = []
    for name in selected:
        outputs.extend(NODES[name](db, user_id))

    # Persist insights (replace today's set for idempotent re-runs).
    db.query(AgentInsight).filter(AgentInsight.user_id == user_id).delete()
    insight_rows: list[AgentInsight] = []
    for o in outputs:
        row = AgentInsight(
            user_id=user_id, agent=o["agent"], type=o["type"], title=o["title"],
            body=o["body"], severity=o.get("severity", "info"), data=o.get("data"),
        )
        db.add(row)
        insight_rows.append(row)
    db.commit()

    plan_dict = orchestrator.synthesize(db, user_id, outputs, request)
    plan = _upsert_plan(db, user_id, plan_dict)
    return insight_rows, plan


def _upsert_plan(db: Session, user_id: str, plan_dict: dict) -> DailyPlan:
    today = date.today()
    existing = db.execute(
        select(DailyPlan).where(DailyPlan.user_id == user_id, DailyPlan.plan_date == today)
    ).scalar_one_or_none()
    if existing:
        existing.focus_items = plan_dict["focus_items"]
        existing.avoid_items = plan_dict.get("avoid_items")
        existing.summary = plan_dict["summary"]
        db.commit()
        return existing
    plan = DailyPlan(
        user_id=user_id, plan_date=today,
        focus_items=plan_dict["focus_items"],
        avoid_items=plan_dict.get("avoid_items"),
        summary=plan_dict["summary"],
    )
    db.add(plan)
    db.commit()
    return plan
