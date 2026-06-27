"""Test fixtures — isolated temp SQLite DB + authenticated client."""
from __future__ import annotations

import os
import tempfile

import pytest

# Point the app at a throwaway DB BEFORE any app import (settings is cached).
_TMP_DB = os.path.join(tempfile.gettempdir(), "agentos_test.db")
if os.path.exists(_TMP_DB):
    os.remove(_TMP_DB)
os.environ["DATABASE_URL"] = f"sqlite:///{_TMP_DB}"
os.environ["JWT_SECRET"] = "test-secret"

from fastapi.testclient import TestClient  # noqa: E402

from app.db.session import init_db  # noqa: E402
from app.main import app  # noqa: E402


@pytest.fixture(scope="session", autouse=True)
def _db():
    init_db()
    yield


@pytest.fixture()
def client() -> TestClient:
    return TestClient(app)


@pytest.fixture()
def auth_client(client: TestClient) -> TestClient:
    import uuid

    email = f"user_{uuid.uuid4().hex[:8]}@test.io"
    r = client.post("/api/v1/auth/signup", json={"email": email, "password": "password123"})
    assert r.status_code == 201, r.text
    token = r.json()["access_token"]
    client.headers.update({"Authorization": f"Bearer {token}"})
    return client
