import base64
import hashlib
import hmac
import json
import os
import secrets
import time

from fastapi import APIRouter, Header, HTTPException, status
from pydantic import BaseModel

TOKEN_TTL_SECONDS = 60 * 60 * 24 * 30

router = APIRouter(prefix="/api/auth", tags=["auth"])


class LoginIn(BaseModel):
    username: str
    password: str


class LoginOut(BaseModel):
    token: str
    username: str
    expires_at: int


def _credentials() -> tuple[str, str]:
    return os.environ.get("APP_USERNAME", "").strip(), os.environ.get("APP_PASSWORD", "")


def auth_enabled() -> bool:
    return bool(_credentials()[1]) or bool(os.environ.get("VERCEL"))


def _secret() -> bytes:
    explicit = os.environ.get("APP_SECRET", "")
    if explicit:
        return explicit.encode()
    username, password = _credentials()
    return hashlib.sha256(f"kf:{username}:{password}".encode()).digest()


def _b64(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode()


def _unb64(text: str) -> bytes:
    return base64.urlsafe_b64decode(text + "=" * (-len(text) % 4))


def issue_token(username: str, now: float | None = None) -> tuple[str, int]:
    expires_at = int((now or time.time()) + TOKEN_TTL_SECONDS)
    body = _b64(json.dumps({"u": username, "exp": expires_at}, separators=(",", ":")).encode())
    sig = _b64(hmac.new(_secret(), body.encode(), hashlib.sha256).digest())
    return f"{body}.{sig}", expires_at


def verify_token(token: str) -> str | None:
    try:
        body, sig = token.split(".", 1)
        expected = _b64(hmac.new(_secret(), body.encode(), hashlib.sha256).digest())
        if not hmac.compare_digest(sig, expected):
            return None
        payload = json.loads(_unb64(body))
    except (ValueError, json.JSONDecodeError):
        return None
    if payload.get("exp", 0) < time.time() or payload.get("u") != _credentials()[0]:
        return None
    return payload["u"]


def require_auth(authorization: str | None = Header(default=None)) -> None:
    if not auth_enabled():
        return
    token = authorization[7:] if authorization and authorization.startswith("Bearer ") else ""
    if not token or verify_token(token) is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Please log in again", headers={"WWW-Authenticate": "Bearer"})


@router.get("/status")
def auth_status():
    return {"enabled": auth_enabled()}


@router.post("/login", response_model=LoginOut)
def login(data: LoginIn):
    username, password = _credentials()
    user_ok = secrets.compare_digest(data.username.strip().lower().encode(), username.lower().encode())
    pass_ok = secrets.compare_digest(data.password.encode(), password.encode())
    if not (password and user_ok and pass_ok):
        time.sleep(0.6)
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Wrong username or password")
    token, expires_at = issue_token(username)
    return LoginOut(token=token, username=username, expires_at=expires_at)
