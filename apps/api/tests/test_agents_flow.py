"""End-to-end MVP flow: add data -> run agents -> get daily plan + insights."""
from __future__ import annotations

from datetime import date, timedelta

API = "/api/v1"


def test_finance_summary_and_runway(auth_client):
    auth_client.post(f"{API}/finance/accounts",
                     json={"name": "Checking", "type": "checking", "balance": 6000})
    auth_client.post(f"{API}/finance/accounts",
                     json={"name": "Card", "type": "credit", "balance": 1000})
    today = date.today().isoformat()
    auth_client.post(f"{API}/finance/transactions",
                     json={"amount": 3000, "category": "freelance", "date": today})
    auth_client.post(f"{API}/finance/transactions",
                     json={"amount": -2000, "category": "rent", "date": today})

    s = auth_client.get(f"{API}/finance/summary").json()
    assert s["net_worth"] == 5000  # 6000 assets - 1000 liability
    assert s["monthly_income"] == 3000
    assert s["monthly_expenses"] == 2000
    assert s["runway_months"] is not None


def test_hustle_revenue_by_source(auth_client):
    h = auth_client.post(f"{API}/hustles",
                         json={"name": "YT", "type": "youtube"}).json()
    d = date.today().isoformat()
    auth_client.post(f"{API}/hustles/{h['id']}/metrics",
                     json={"metric": "revenue", "value": 500, "recorded_at": d})
    rev = auth_client.get(f"{API}/hustles/revenue").json()
    assert rev["total_revenue"] == 500
    assert rev["sources"][0]["share_pct"] == 100.0


def test_goal_progress_and_forecast(auth_client):
    g = auth_client.post(f"{API}/goals", json={
        "title": "Save $10k", "category": "financial",
        "target_value": 10000, "current_value": 2500, "unit": "USD",
        "deadline": (date.today() + timedelta(days=120)).isoformat(),
    }).json()
    assert g["progress"] == 25
    fc = auth_client.get(f"{API}/goals/{g['id']}/forecast").json()
    assert fc["progress"] == 25
    assert "message" in fc


def test_full_agent_run_produces_plan(auth_client):
    # seed a bit of data
    auth_client.post(f"{API}/finance/accounts",
                     json={"name": "Checking", "type": "checking", "balance": 3000})
    today = date.today().isoformat()
    auth_client.post(f"{API}/finance/transactions",
                     json={"amount": 1000, "category": "income", "date": today})
    auth_client.post(f"{API}/finance/transactions",
                     json={"amount": -2500, "category": "spend", "date": today})
    auth_client.post(f"{API}/goals", json={"title": "Grow", "category": "business",
                                           "target_value": 100, "current_value": 10, "unit": "%"})

    run = auth_client.post(f"{API}/agents/run", json={}).json()
    assert "plan" in run
    assert len(run["plan"]["focus_items"]) >= 1
    # negative cash flow should surface a finance alert
    titles = [i["title"] for i in run["insights"]]
    assert any("cash flow" in t.lower() for t in titles)

    # plan/today returns the generated plan
    plan = auth_client.get(f"{API}/plan/today")
    assert plan.status_code == 200
    assert plan.json()["summary"]

    # CEO Q&A responds
    ask = auth_client.post(f"{API}/agents/ceo/ask", json={"question": "How am I doing?"})
    assert ask.status_code == 200
    assert ask.json()["answer"]
