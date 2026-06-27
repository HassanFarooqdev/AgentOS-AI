"""Seed a demo user with realistic data so the dashboard + agents have
something to reason about out of the box.

Run from apps/api:  python -m scripts.seed
Login:  demo@agentos.ai  /  demo12345
"""
from __future__ import annotations

from datetime import date, timedelta

from sqlalchemy import select

from app.agents.graph import run_graph
from app.core.security import hash_password
from app.db.models import (
    FinancialAccount,
    Goal,
    Hustle,
    HustleMetric,
    Transaction,
    User,
)
from app.db.session import SessionLocal, init_db

DEMO_EMAIL = "demo@agentos.ai"
DEMO_PASSWORD = "demo12345"


def seed() -> None:
    init_db()
    db = SessionLocal()
    try:
        existing = db.execute(select(User).where(User.email == DEMO_EMAIL)).scalar_one_or_none()
        if existing:
            print(f"Demo user already exists ({DEMO_EMAIL}); re-running agents only.")
            run_graph(db, existing.id, "Generate my daily action plan.")
            print("Done.")
            return

        user = User(
            email=DEMO_EMAIL,
            full_name="Demo Entrepreneur",
            hashed_password=hash_password(DEMO_PASSWORD),
            plan="pro",
        )
        db.add(user)
        db.commit()
        db.refresh(user)

        # ── Finance: checking + savings + a credit card (liability) ──
        checking = FinancialAccount(user_id=user.id, name="Checking", type="checking", balance=4200)
        savings = FinancialAccount(user_id=user.id, name="Emergency Fund", type="savings",
                                   balance=9000)
        card = FinancialAccount(user_id=user.id, name="Credit Card", type="credit", balance=1800)
        db.add_all([checking, savings, card])
        db.commit()

        today = date.today()
        txns = [
            # income
            Transaction(user_id=user.id, account_id=checking.id, amount=2600,
                        category="freelance", description="Client retainer",
                        date=today - timedelta(days=5), source="hustle"),
            Transaction(user_id=user.id, account_id=checking.id, amount=850,
                        category="youtube", description="AdSense payout",
                        date=today - timedelta(days=12), source="hustle"),
            # expenses
            Transaction(user_id=user.id, account_id=checking.id, amount=-1500,
                        category="rent", description="Rent", date=today - timedelta(days=20)),
            Transaction(user_id=user.id, account_id=checking.id, amount=-600,
                        category="food", description="Groceries+dining",
                        date=today - timedelta(days=8)),
            Transaction(user_id=user.id, account_id=card.id, amount=-450,
                        category="software", description="SaaS subscriptions",
                        date=today - timedelta(days=3)),
            Transaction(user_id=user.id, account_id=checking.id, amount=-300,
                        category="ads", description="Lead-gen ads",
                        date=today - timedelta(days=2)),
        ]
        db.add_all(txns)
        db.commit()

        # ── Side hustles: YouTube (RPM dropping), Freelance (growing), TikTok (flat) ──
        yt = Hustle(user_id=user.id, name="YouTube Channel", type="youtube")
        fl = Hustle(user_id=user.id, name="Freelance / Agency", type="freelance")
        tk = Hustle(user_id=user.id, name="TikTok", type="tiktok")
        db.add_all([yt, fl, tk])
        db.commit()

        metrics: list[HustleMetric] = []
        # YouTube RPM falling ~22% (the §1 worked example), revenue with it.
        for i, (rpm, rev) in enumerate(
            [(6.0, 300), (5.6, 280), (5.0, 240), (4.7, 210)]
        ):
            d = today - timedelta(days=(3 - i) * 7)
            metrics.append(HustleMetric(hustle_id=yt.id, metric="rpm", value=rpm, recorded_at=d))
            metrics.append(HustleMetric(hustle_id=yt.id, metric="revenue", value=rev,
                                        recorded_at=d))
        # Freelance revenue growing.
        for i, rev in enumerate([900, 1100, 1300, 1600]):
            d = today - timedelta(days=(3 - i) * 7)
            metrics.append(HustleMetric(hustle_id=fl.id, metric="revenue", value=rev,
                                        recorded_at=d))
        # TikTok flat-ish.
        for i, rev in enumerate([120, 110, 130, 125]):
            d = today - timedelta(days=(3 - i) * 7)
            metrics.append(HustleMetric(hustle_id=tk.id, metric="revenue", value=rev,
                                        recorded_at=d))
        db.add_all(metrics)
        db.commit()

        # ── Goals ──
        db.add_all([
            Goal(user_id=user.id, title="Build 6-month runway", category="financial",
                 target_value=18000, current_value=9000, unit="USD",
                 deadline=today + timedelta(days=180)),
            Goal(user_id=user.id, title="Hit $5k/mo recurring revenue", category="business",
                 target_value=5000, current_value=3450, unit="USD",
                 deadline=today + timedelta(days=120)),
            Goal(user_id=user.id, title="Finish Agentic AI Engineer track", category="learning",
                 target_value=100, current_value=40, unit="%",
                 deadline=today + timedelta(days=90)),
        ])
        db.commit()

        # ── Run the agent graph to produce insights + today's plan ──
        insights, plan = run_graph(db, user.id, "Generate my daily action plan.")
        print(f"Seeded demo user {DEMO_EMAIL} / {DEMO_PASSWORD}")
        print(f"  {len(insights)} insights generated")
        print(f"  Daily plan: {plan.summary}")
        for f in plan.focus_items:
            print(f"   • {f['title']}  ({f['agent']})")
    finally:
        db.close()


if __name__ == "__main__":
    seed()
