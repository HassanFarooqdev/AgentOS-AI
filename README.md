# AgentOS AI

> An autonomous multi-agent digital wealth, business & career operating system for digital entrepreneurs.

This repository contains a working **Phase-1 MVP** of the vision described in
[PROJECT.md](PROJECT.md): the CEO/Orchestrator plus the Finance, Side-Hustle and
Goal agents, an LLM cost-control router, and a unified Next.js dashboard with the
**daily action plan** as its centerpiece.

It is built to **run with zero external services**: SQLite by default and a
rule-based reasoning fallback when no LLM keys are present — so you can clone and
run it immediately, then layer in Postgres/pgvector and real models later.

## What's implemented (MVP / Phase 1)

| Area | Status |
|---|---|
| Auth (JWT signup/login/me/refresh) | ✅ |
| Finance agent — accounts, transactions, net worth, cash flow, **runway** | ✅ |
| Side-Hustle agent — hustles, metrics, **revenue-by-source**, growth/RPM-drop detection | ✅ |
| Goal agent — goals, progress %, **ETA forecast** | ✅ |
| CEO Orchestrator — synthesizes the **daily action plan** + "How am I doing?" Q&A | ✅ |
| LLM router + `ai_usage` metering + free-tier action cap (§13) | ✅ |
| Unified dashboard (net worth, revenue chart, goals, plan, insights) | ✅ |
| The other 8 agents (investment/content/lead/learning/productivity/forecast/risk/opportunity) | 🟡 registered stubs (Phase 2/3) |
| Real integrations (YouTube/Teller/Finnhub/…), Alembic, billing webhooks | 🟡 scaffolded |

## Architecture

```
apps/web   → Next.js + Tailwind + Recharts dashboard
apps/api   → FastAPI + SQLAlchemy + the LangGraph-style agent graph
             app/agents/  graph.py · orchestrator.py · nodes/ · tools/ · llm_router.py · memory.py
```
The agent graph (`apps/api/app/agents/graph.py`) mirrors the LangGraph
hierarchical-orchestrator pattern with a dependency-free runner; each node is
`run(db, user_id) -> list[dict]`, so swapping in `langgraph.StateGraph` later is
a drop-in. See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Quickstart

### 1. Backend (FastAPI)

```bash
cd apps/api
python -m venv .venv
# Windows: .venv\Scripts\activate     macOS/Linux: source .venv/bin/activate
.venv/Scripts/python -m pip install -r requirements.txt

# seed a demo user + data and generate a daily plan
.venv/Scripts/python -m scripts.seed

# run the API
.venv/Scripts/python -m uvicorn app.main:app --reload --port 8000
```
- API docs (Swagger): http://localhost:8000/docs
- Health: http://localhost:8000/health
- Demo login: **demo@agentos.ai / demo12345**

Run the tests:
```bash
cd apps/api && .venv/Scripts/python -m pytest
```

### 2. Frontend (Next.js)

```bash
cd apps/web
npm install
cp .env.local.example .env.local      # NEXT_PUBLIC_API_URL=http://localhost:8000/api/v1
npm run dev
```
Open http://localhost:3000 and log in with the demo account.

### 3. (Optional) Postgres + Redis

```bash
docker compose up -d
# then set DATABASE_URL=postgresql://postgres:postgres@localhost:5432/agentos in apps/api/.env
```

### 4. (Optional) Enable real LLMs

Set any of `ANTHROPIC_API_KEY` / `OPENAI_API_KEY` / `GOOGLE_API_KEY` /
`DEEPSEEK_API_KEY` in `apps/api/.env`. The router picks cheap "worker" models for
specialists and the orchestrator model for synthesis, metering every call into
`ai_usage`. Without keys, agents use deterministic, data-driven reasoning.

## License
Proprietary — see [PROJECT.md](PROJECT.md).
