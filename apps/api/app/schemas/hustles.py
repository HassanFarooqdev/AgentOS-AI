from __future__ import annotations

from datetime import date, datetime

from pydantic import BaseModel, Field


class HustleCreate(BaseModel):
    name: str
    type: str = Field(description="youtube | tiktok | freelance | agency")
    platform_account_id: str | None = None


class HustleOut(BaseModel):
    id: str
    name: str
    type: str
    platform_account_id: str | None
    created_at: datetime
    model_config = {"from_attributes": True}


class MetricCreate(BaseModel):
    metric: str = Field(description="revenue | subscribers | views | rpm | followers")
    value: float
    recorded_at: date


class MetricOut(BaseModel):
    id: str
    hustle_id: str
    metric: str
    value: float
    recorded_at: date
    model_config = {"from_attributes": True}


class RevenueSource(BaseModel):
    hustle_id: str
    name: str
    type: str
    revenue: float
    share_pct: float


class RevenueDashboard(BaseModel):
    total_revenue: float
    sources: list[RevenueSource]
