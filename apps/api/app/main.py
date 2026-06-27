"""FastAPI entrypoint (§6). Wires routers under /api/v1, CORS for the Next.js
frontend, and creates tables on startup (SQLite dev; Alembic in prod)."""
from __future__ import annotations

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.db.session import init_db
from app.routers import agents, auth, finance, goals, hustles

API_PREFIX = "/api/v1"


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    yield


app = FastAPI(
    title="AgentOS AI API",
    version="0.1.0",
    description="Autonomous multi-agent wealth/business/career OS — MVP backend.",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.app_url, "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

for r in (auth.router, finance.router, hustles.router, goals.router, agents.router):
    app.include_router(r, prefix=API_PREFIX)


@app.get("/health", tags=["meta"])
def health() -> dict:
    return {
        "status": "ok",
        "app": settings.app_name,
        "env": settings.node_env,
        "db": "sqlite" if settings.is_sqlite else "postgres",
        "llm_mode": "live" if settings.llm_enabled else "offline (rule-based fallback)",
    }


@app.get("/", tags=["meta"])
def root() -> dict:
    return {"name": settings.app_name, "docs": "/docs", "health": "/health"}
