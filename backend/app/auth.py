import base64
import hashlib
import hmac
import os
import secrets
import threading
import time

import jwt
from fastapi import APIRouter, Header, HTTPException, Request, status
from pydantic import BaseModel

TOKEN_TTL_SECONDS = 60 * 60 * 24 * 30
ISSUER = "kumaran-finance"
ALGORITHM = "HS256"
HASH_SCHEME = "pbkdf2_sha256"
HASH_ITERATIONS = 600_000
MAX_FAILURES = 5
LOCKOUT_SECONDS = 15 * 60

router = APIRouter(prefix="/api/auth", tags=["auth"])

_failures: dict[str, list[float]] = {}
_failures_lock = threading.Lock()


class LoginIn(BaseModel):
    username: str
    password: str


class LoginOut(BaseModel):
    token: str
    username: str
    expires_at: int


def hash_password(password: str, salt: bytes | None = None, iterations: int = HASH_ITERATIONS) -> str:
    """Return a self-describing PBKDF2-SHA256 hash suitable for the APP_USERS variable."""
    salt = salt or secrets.token_bytes(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, iterations)
    return f"{HASH_SCHEME}${iterations}${base64.b64encode(salt).decode()}${base64.b64encode(digest).decode()}"


def verify_password(password: str, stored: str) -> bool:
    try:
        scheme, iterations, salt, digest = stored.split("$")
        if scheme != HASH_SCHEME:
            return False
        expected = base64.b64decode(digest)
        actual = hashlib.pbkdf2_hmac("sha256", password.encode(), base64.b64decode(salt), int(iterations))
    except (ValueError, TypeError):
        return False
    return hmac.compare_digest(actual, expected)


def users() -> dict[str, str]:
    """Parse APP_USERS: comma-separated username:hash pairs."""
    result: dict[str, str] = {}
    for entry in os.environ.get("APP_USERS", "").split(","):
        name, sep, stored = entry.strip().partition(":")
        if sep and name and stored:
            result[name.strip().lower()] = stored.strip()
    return result


def auth_enabled() -> bool:
    return bool(users()) or bool(os.environ.get("VERCEL"))


def _secret() -> str:
    explicit = os.environ.get("APP_SECRET", "")
    if explicit:
        return explicit
    return hashlib.sha256(("kf-secret:" + os.environ.get("APP_USERS", "")).encode()).hexdigest()


def _password_version(stored: str) -> str:
    return hashlib.sha256(stored.encode()).hexdigest()[:16]


def issue_token(username: str, now: int | None = None) -> tuple[str, int]:
    issued = now or int(time.time())
    expires_at = issued + TOKEN_TTL_SECONDS
    claims = {"sub": username, "iss": ISSUER, "iat": issued, "exp": expires_at, "pv": _password_version(users()[username])}
    return jwt.encode(claims, _secret(), algorithm=ALGORITHM), expires_at


def verify_token(token: str) -> str | None:
    try:
        claims = jwt.decode(token, _secret(), algorithms=[ALGORITHM], issuer=ISSUER, options={"require": ["sub", "exp", "iat", "pv"]})
    except jwt.PyJWTError:
        return None
    stored = users().get(claims["sub"])
    if stored is None or not hmac.compare_digest(claims["pv"], _password_version(stored)):
        return None
    return claims["sub"]


def require_auth(authorization: str | None = Header(default=None)) -> None:
    if not auth_enabled():
        return
    token = authorization[7:] if authorization and authorization.startswith("Bearer ") else ""
    if not token or verify_token(token) is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Please log in again", headers={"WWW-Authenticate": "Bearer"})


def _throttle_key(request: Request, username: str) -> str:
    forwarded = request.headers.get("x-forwarded-for", "")
    ip = forwarded.split(",")[0].strip() or (request.client.host if request.client else "unknown")
    return f"{ip}|{username}"


def _locked(key: str, now: float) -> bool:
    with _failures_lock:
        recent = [t for t in _failures.get(key, []) if now - t < LOCKOUT_SECONDS]
        _failures[key] = recent
        return len(recent) >= MAX_FAILURES


def _record_failure(key: str, now: float) -> None:
    with _failures_lock:
        _failures.setdefault(key, []).append(now)


@router.get("/status")
def auth_status():
    return {"enabled": auth_enabled()}


@router.post("/login", response_model=LoginOut)
def login(data: LoginIn, request: Request):
    username = data.username.strip().lower()
    key = _throttle_key(request, username)
    now = time.time()
    if _locked(key, now):
        raise HTTPException(status.HTTP_429_TOO_MANY_REQUESTS, "Too many attempts. Try again in 15 minutes.")
    stored = users().get(username)
    valid = stored is not None and verify_password(data.password, stored)
    if not valid:
        _record_failure(key, now)
        time.sleep(0.5)
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Wrong username or password")
    with _failures_lock:
        _failures.pop(key, None)
    token, expires_at = issue_token(username)
    return LoginOut(token=token, username=username, expires_at=expires_at)


@router.get("/me")
def me(authorization: str | None = Header(default=None)):
    require_auth(authorization)
    token = authorization[7:] if authorization else ""
    return {"username": verify_token(token) if token else None}
