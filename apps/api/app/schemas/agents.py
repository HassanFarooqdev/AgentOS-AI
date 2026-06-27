from __future__ import annotations

from datetime import date, datetime
from typing import Any

from pydantic import BaseModel


class AgentRunRequest(BaseModel):
    agents: list[str] | None = None  # None => orchestrator decides (all relevant)
    request: str = "Generate my daily action plan."


class InsightOut(BaseModel):
    id: str
    agent: str
    type: str
    title: str
    body: str
    severity: str
    data: dict[str, Any] | None
    created_at: datetime
    model_config = {"from_attributes": True}


class FocusItem(BaseModel):
    title: str
    why: str
    agent: str


class DailyPlanOut(BaseModel):
    id: str
    plan_date: date
    summary: str | None
    focus_items: list[FocusItem]
    avoid_items: list[str] | None
    model_config = {"from_attributes": True}


class AgentRunResult(BaseModel):
    insights: list[InsightOut]
    plan: DailyPlanOut


class CEOAskRequest(BaseModel):
    question: str = "How am I doing?"


class CEOAskResponse(BaseModel):
    answer: str
    model: str
