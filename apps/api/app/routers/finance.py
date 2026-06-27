"""Finance routes (§11, Agent 2)."""
from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.agents.tools.finance_tools import compute_summary
from app.db.models import FinancialAccount, Transaction, User
from app.db.session import get_db
from app.routers.deps import get_current_user
from app.schemas.finance import (
    AccountCreate,
    AccountOut,
    FinanceSummary,
    TransactionCreate,
    TransactionOut,
)

router = APIRouter(prefix="/finance", tags=["finance"])


@router.get("/accounts", response_model=list[AccountOut])
def list_accounts(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return db.execute(
        select(FinancialAccount).where(FinancialAccount.user_id == user.id)
    ).scalars().all()


@router.post("/accounts", response_model=AccountOut, status_code=201)
def create_account(
    body: AccountCreate, user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    acct = FinancialAccount(user_id=user.id, **body.model_dump())
    db.add(acct)
    db.commit()
    db.refresh(acct)
    return acct


@router.get("/transactions", response_model=list[TransactionOut])
def list_transactions(
    account_id: str | None = None,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    q = select(Transaction).where(Transaction.user_id == user.id)
    if account_id:
        q = q.where(Transaction.account_id == account_id)
    return db.execute(q.order_by(Transaction.date.desc())).scalars().all()


@router.post("/transactions", response_model=TransactionOut, status_code=201)
def create_transaction(
    body: TransactionCreate, user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    txn = Transaction(user_id=user.id, **body.model_dump())
    db.add(txn)
    db.commit()
    db.refresh(txn)
    return txn


@router.get("/summary", response_model=FinanceSummary)
def summary(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return compute_summary(db, user.id)


@router.get("/report")
def report(
    period: str = "monthly", user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    """CFO report = the finance summary plus the latest finance-agent narrative."""
    from app.db.models import AgentInsight

    s = compute_summary(db, user.id)
    latest = db.execute(
        select(AgentInsight)
        .where(AgentInsight.user_id == user.id, AgentInsight.agent == "finance",
               AgentInsight.type == "report")
        .order_by(AgentInsight.created_at.desc())
    ).scalars().first()
    return {"period": period, "summary": s, "narrative": latest.body if latest else None}
