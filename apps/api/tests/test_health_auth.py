from __future__ import annotations


def test_health(client):
    r = client.get("/health")
    assert r.status_code == 200
    assert r.json()["status"] == "ok"


def test_auth_flow(client):
    r = client.post("/api/v1/auth/signup", json={"email": "a@b.io", "password": "password123"})
    assert r.status_code == 201
    token = r.json()["access_token"]

    # duplicate signup rejected
    r2 = client.post("/api/v1/auth/signup", json={"email": "a@b.io", "password": "password123"})
    assert r2.status_code == 409

    # login works
    r3 = client.post("/api/v1/auth/login", json={"email": "a@b.io", "password": "password123"})
    assert r3.status_code == 200

    # me requires auth
    assert client.get("/api/v1/auth/me").status_code == 401
    me = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me.status_code == 200
    assert me.json()["email"] == "a@b.io"
