from __future__ import annotations

from datetime import date, datetime

from pydantic import BaseModel, Field


class AccountCreate(BaseModel):
    name: str
    type: str = Field(description="checking | savings | credit | cash")
    balance: float = 0
    currency: str = "USD"
    provider: str | None = "manual"


class AccountOut(BaseModel):
    id: str
    name: str
    type: str
    provider: str | None
    balance: float
    currency: str
    updated_at: datetime
    model_config = {"from_attributes": True}


class TransactionCreate(BaseModel):
    account_id: str | None = None
    amount: float = Field(description="negative = expense, positive = income")
    category: str | None = None
    description: str | None = None
    date: date
    source: str = "manual"


class TransactionOut(BaseModel):
    id: str
    account_id: str | None
    amount: float
    category: str | None
    description: str | None
    date: date
    source: str
    model_config = {"from_attributes": True}


class FinanceSummary(BaseModel):
    net_worth: float
    total_assets: float
    total_liabilities: float
    monthly_income: float
    monthly_expenses: float
    monthly_cash_flow: float
    avg_monthly_expenses: float
    runway_months: float | None
    currency: str = "USD"
