"""Side-hustle routes (§11, Agent 4)."""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.agents.tools.hustle_tools import revenue_by_source
from app.db.models import Hustle, HustleMetric, User
from app.db.session import get_db
from app.routers.deps import get_current_user
from app.schemas.hustles import (
    HustleCreate,
    HustleOut,
    MetricCreate,
    MetricOut,
    RevenueDashboard,
)

router = APIRouter(prefix="/hustles", tags=["hustles"])


def _owned(db: Session, user_id: str, hustle_id: str) -> Hustle:
    h = db.get(Hustle, hustle_id)
    if not h or h.user_id != user_id:
        raise HTTPException(404, "Hustle not found")
    return h


@router.get("", response_model=list[HustleOut])
def list_hustles(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return db.execute(select(Hustle).where(Hustle.user_id == user.id)).scalars().all()


@router.post("", response_model=HustleOut, status_code=201)
def create_hustle(
    body: HustleCreate, user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    h = Hustle(user_id=user.id, **body.model_dump())
    db.add(h)
    db.commit()
    db.refresh(h)
    return h


@router.get("/revenue", response_model=RevenueDashboard)
def revenue(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return revenue_by_source(db, user.id)


@router.get("/{hustle_id}/metrics", response_model=list[MetricOut])
def list_metrics(
    hustle_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    _owned(db, user.id, hustle_id)
    return db.execute(
        select(HustleMetric)
        .where(HustleMetric.hustle_id == hustle_id)
        .order_by(HustleMetric.recorded_at.asc())
    ).scalars().all()


@router.post("/{hustle_id}/metrics", response_model=MetricOut, status_code=201)
def add_metric(
    hustle_id: str,
    body: MetricCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _owned(db, user.id, hustle_id)
    m = HustleMetric(hustle_id=hustle_id, **body.model_dump())
    db.add(m)
    db.commit()
    db.refresh(m)
    return m
