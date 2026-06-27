"""Goal routes (§11, Agent 8)."""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.agents.tools.goal_tools import compute_progress, forecast
from app.db.models import Goal, User
from app.db.session import get_db
from app.routers.deps import get_current_user
from app.schemas.goals import GoalCreate, GoalForecast, GoalOut, GoalUpdate

router = APIRouter(prefix="/goals", tags=["goals"])


def _owned(db: Session, user_id: str, goal_id: str) -> Goal:
    g = db.get(Goal, goal_id)
    if not g or g.user_id != user_id:
        raise HTTPException(404, "Goal not found")
    return g


@router.get("", response_model=list[GoalOut])
def list_goals(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    goals = db.execute(select(Goal).where(Goal.user_id == user.id)).scalars().all()
    for g in goals:
        g.progress = compute_progress(g)
    return goals


@router.post("", response_model=GoalOut, status_code=201)
def create_goal(
    body: GoalCreate, user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    g = Goal(user_id=user.id, **body.model_dump())
    g.progress = compute_progress(g)
    db.add(g)
    db.commit()
    db.refresh(g)
    return g


@router.patch("/{goal_id}", response_model=GoalOut)
def update_goal(
    goal_id: str,
    body: GoalUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    g = _owned(db, user.id, goal_id)
    for k, v in body.model_dump(exclude_unset=True).items():
        setattr(g, k, v)
    g.progress = compute_progress(g)
    db.commit()
    db.refresh(g)
    return g


@router.get("/{goal_id}/forecast", response_model=GoalForecast)
def goal_forecast(
    goal_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    g = _owned(db, user.id, goal_id)
    return forecast(g)
