"""Finance calculators (Agent 2). Pure functions over DB rows — the single
source of truth for net worth, cash flow and runway used by both the
/finance routes and the Finance agent.
"""
from __future__ import annotations

from datetime import date, timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.models import FinancialAccount, Transaction

LIABILITY_TYPES = {"credit"}


def compute_summary(db: Session, user_id: str) -> dict:
    accounts = db.execute(
        select(FinancialAccount).where(FinancialAccount.user_id == user_id)
    ).scalars().all()

    total_assets = sum(float(a.balance) for a in accounts if a.type not in LIABILITY_TYPES)
    total_liabilities = sum(float(a.balance) for a in accounts if a.type in LIABILITY_TYPES)
    net_worth = total_assets - total_liabilities

    today = date.today()
    month_ago = today - timedelta(days=30)
    txns = db.execute(
        select(Transaction).where(
            Transaction.user_id == user_id, Transaction.date >= month_ago
        )
    ).scalars().all()

    monthly_income = sum(float(t.amount) for t in txns if float(t.amount) > 0)
    monthly_expenses = -sum(float(t.amount) for t in txns if float(t.amount) < 0)
    monthly_cash_flow = monthly_income - monthly_expenses

    # Average monthly expenses over the trailing 90 days (smoother runway).
    q_ago = today - timedelta(days=90)
    q_txns = db.execute(
        select(Transaction).where(
            Transaction.user_id == user_id, Transaction.date >= q_ago
        )
    ).scalars().all()
    q_expenses = -sum(float(t.amount) for t in q_txns if float(t.amount) < 0)
    avg_monthly_expenses = round(q_expenses / 3, 2) if q_expenses else monthly_expenses

    cash = sum(
        float(a.balance) for a in accounts if a.type in {"checking", "savings", "cash"}
    )
    runway = round(cash / avg_monthly_expenses, 1) if avg_monthly_expenses > 0 else None

    return {
        "net_worth": round(net_worth, 2),
        "total_assets": round(total_assets, 2),
        "total_liabilities": round(total_liabilities, 2),
        "monthly_income": round(monthly_income, 2),
        "monthly_expenses": round(monthly_expenses, 2),
        "monthly_cash_flow": round(monthly_cash_flow, 2),
        "avg_monthly_expenses": avg_monthly_expenses,
        "runway_months": runway,
        "currency": accounts[0].currency if accounts else "USD",
    }
