"""Agent + plan routes (§11). Trigger the graph, query insights, CEO Q&A,
and read/regenerate today's daily action plan.
"""
from __future__ import annotations

from datetime import date, datetime, time, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.agents import orchestrator
from app.agents.graph import run_graph
from app.core.config import settings
from app.db.models import AgentInsight, AgentMemory, DailyPlan, User
from app.db.session import get_db
from app.routers.deps import get_current_user
from app.schemas.agents import (
    AgentRunRequest,
    AgentRunResult,
    CEOAskRequest,
    CEOAskResponse,
    DailyPlanOut,
    InsightOut,
)

router = APIRouter(tags=["agents"])


def _enforce_free_cap(db: Session, user: User) -> None:
    """Throttle free-tier AI actions (LLM_DAILY_ACTION_CAP_FREE) — §13 cost guard."""
    if user.plan != "free":
        return
    start = datetime.combine(date.today(), time.min, tzinfo=timezone.utc)
    runs_today = db.execute(
        select(func.count(AgentMemory.id)).where(
            AgentMemory.user_id == user.id,
            AgentMemory.agent == "orchestrator",
            AgentMemory.created_at >= start,
        )
    ).scalar_one()
    if runs_today >= settings.llm_daily_action_cap_free:
        raise HTTPException(
            status.HTTP_429_TOO_MANY_REQUESTS,
            f"Free-tier daily AI-action cap ({settings.llm_daily_action_cap_free}) reached. "
            "Upgrade to Pro for unlimited agent runs.",
        )


@router.post("/agents/run", response_model=AgentRunResult)
def run_agents(
    body: AgentRunRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _enforce_free_cap(db, user)
    insights, plan = run_graph(db, user.id, body.request, body.agents)
    return AgentRunResult(
        insights=[InsightOut.model_validate(i) for i in insights],
        plan=DailyPlanOut.model_validate(plan),
    )


@router.post("/agents/ceo/ask", response_model=CEOAskResponse)
def ceo_ask(
    body: CEOAskRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    insights = db.execute(
        select(AgentInsight).where(AgentInsight.user_id == user.id)
    ).scalars().all()
    answer, model = orchestrator.answer_question(
        db, user.id, [_to_dict(i) for i in insights], body.question
    )
    return CEOAskResponse(answer=answer, model=model)


@router.get("/insights", response_model=list[InsightOut])
def list_insights(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return db.execute(
        select(AgentInsight)
        .where(AgentInsight.user_id == user.id)
        .order_by(AgentInsight.created_at.desc())
    ).scalars().all()


@router.get("/plan/today", response_model=DailyPlanOut)
def plan_today(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    plan = db.execute(
        select(DailyPlan).where(
            DailyPlan.user_id == user.id, DailyPlan.plan_date == date.today()
        )
    ).scalar_one_or_none()
    if not plan:
        raise HTTPException(404, "No plan yet — POST /api/v1/plan/generate first.")
    return plan


@router.post("/plan/generate", response_model=DailyPlanOut)
def plan_generate(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _enforce_free_cap(db, user)
    _, plan = run_graph(db, user.id, "Generate my daily action plan.", None)
    return plan


def _to_dict(i: AgentInsight) -> dict:
    return {
        "agent": i.agent, "type": i.type, "title": i.title,
        "body": i.body, "severity": i.severity, "data": i.data,
    }
