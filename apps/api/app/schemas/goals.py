from __future__ import annotations

from datetime import date

from pydantic import BaseModel, Field


class GoalCreate(BaseModel):
    title: str
    category: str = Field(description="financial | business | learning")
    target_value: float | None = None
    current_value: float = 0
    unit: str | None = None
    deadline: date | None = None


class GoalUpdate(BaseModel):
    current_value: float | None = None
    progress: int | None = Field(default=None, ge=0, le=100)
    title: str | None = None
    deadline: date | None = None


class GoalOut(BaseModel):
    id: str
    title: str
    category: str
    target_value: float | None
    current_value: float
    unit: str | None
    deadline: date | None
    progress: int
    model_config = {"from_attributes": True}


class GoalForecast(BaseModel):
    goal_id: str
    progress: int
    on_track: bool
    eta: date | None
    message: str
