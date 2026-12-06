import pytest


@pytest.fixture
def secured(monkeypatch, client):
    monkeypatch.setenv("APP_USERNAME", "ramu")
    monkeypatch.setenv("APP_PASSWORD", "test-pass")
    monkeypatch.setenv("APP_SECRET", "unit-test-secret")
    return client


def test_api_requires_token(secured):
    assert secured.get("/api/borrowers").status_code == 401
    assert secured.get("/api/health").status_code == 200
    assert secured.get("/api/auth/status").json() == {"enabled": True}


def test_login_and_use_token(secured):
    bad = secured.post("/api/auth/login", json={"username": "ramu", "password": "nope"})
    assert bad.status_code == 401
    good = secured.post("/api/auth/login", json={"username": "Ramu ", "password": "test-pass"})
    assert good.status_code == 200
    token = good.json()["token"]
    assert secured.get("/api/dashboard", headers={"Authorization": f"Bearer {token}"}).status_code == 200
    assert secured.get("/api/dashboard", headers={"Authorization": f"Bearer {token}x"}).status_code == 401


def test_token_invalid_after_password_change(secured, monkeypatch):
    monkeypatch.delenv("APP_SECRET")
    token = secured.post("/api/auth/login", json={"username": "ramu", "password": "test-pass"}).json()["token"]
    monkeypatch.setenv("APP_PASSWORD", "changed")
    assert secured.get("/api/dashboard", headers={"Authorization": f"Bearer {token}"}).status_code == 401
