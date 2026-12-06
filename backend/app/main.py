import os
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import Depends, FastAPI
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from app import auth
from app.db import IS_SQLITE, init_db
from app.routers import borrowers, dashboard, debts, loans, payments

FRONTEND_DIST = Path(__file__).resolve().parent.parent.parent / "frontend" / "dist"


@asynccontextmanager
async def lifespan(_app: FastAPI):
    if IS_SQLITE:
        init_db()
    yield


_public_docs = not os.environ.get("VERCEL")
app = FastAPI(
    title="Kumaran Finance API",
    lifespan=lifespan,
    docs_url="/api/docs" if _public_docs else None,
    redoc_url=None,
    openapi_url="/api/openapi.json" if _public_docs else None,
)

app.include_router(auth.router)
for module in (borrowers, loans, payments, debts, dashboard):
    app.include_router(module.router, dependencies=[Depends(auth.require_auth)])


@app.get("/api/health")
def health():
    return {"ok": True}


if FRONTEND_DIST.exists():
    app.mount("/assets", StaticFiles(directory=FRONTEND_DIST / "assets"), name="assets")

    @app.get("/{full_path:path}", include_in_schema=False)
    def spa(full_path: str):
        candidate = (FRONTEND_DIST / full_path).resolve()
        if full_path and candidate.is_file() and candidate.is_relative_to(FRONTEND_DIST.resolve()):
            return FileResponse(candidate)
        return FileResponse(FRONTEND_DIST / "index.html")
