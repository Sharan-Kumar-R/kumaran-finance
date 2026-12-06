import pytest

from app import auth


@pytest.fixture
def secured(monkeypatch, client):
    entries = ",".join(f"{u}:{auth.hash_password('test-pass', iterations=1000)}" for u in ("ramu", "sharan"))
    monkeypatch.setenv("APP_USERS", entries)
    monkeypatch.setenv("APP_SECRET", "unit-test-secret-that-is-at-least-32-bytes-long")
    auth._failures.clear()
    return client


def login(client, username="ramu", password="test-pass"):
    return client.post("/api/auth/login", json={"username": username, "password": password})


def test_api_requires_token(secured):
    assert secured.get("/api/borrowers").status_code == 401
    assert secured.get("/api/health").status_code == 200
    assert secured.get("/api/auth/status").json() == {"enabled": True}


def test_both_users_can_log_in(secured):
    for name in ("ramu", "Sharan "):
        res = login(secured, name)
        assert res.status_code == 200
        token = res.json()["token"]
        assert token.count(".") == 2
        assert secured.get("/api/dashboard", headers={"Authorization": f"Bearer {token}"}).status_code == 200
        assert secured.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"}).json() == {"username": name.strip().lower()}


def test_wrong_password_and_tampered_token(secured):
    assert login(secured, password="nope").status_code == 401
    assert login(secured, username="ghost").status_code == 401
    token = login(secured).json()["token"]
    assert secured.get("/api/dashboard", headers={"Authorization": f"Bearer {token}x"}).status_code == 401


def test_password_change_invalidates_token(secured, monkeypatch):
    token = login(secured).json()["token"]
    monkeypatch.setenv("APP_USERS", f"ramu:{auth.hash_password('new-pass', iterations=1000)}")
    assert secured.get("/api/dashboard", headers={"Authorization": f"Bearer {token}"}).status_code == 401


def test_lockout_after_repeated_failures(secured):
    for _ in range(auth.MAX_FAILURES):
        assert login(secured, password="bad").status_code == 401
    assert login(secured).status_code == 429


def test_password_hash_roundtrip():
    stored = auth.hash_password("kumaran", iterations=1000)
    assert auth.verify_password("kumaran", stored)
    assert not auth.verify_password("Kumaran", stored)
    assert not auth.verify_password("kumaran", "garbage")
