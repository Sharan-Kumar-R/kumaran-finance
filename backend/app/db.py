import os
from datetime import date
from pathlib import Path
from typing import Iterator

from fastapi import Header
from sqlalchemy import Engine, event, text
from sqlalchemy.pool import NullPool
from sqlmodel import Session, SQLModel, create_engine

DATA_DIR = Path(__file__).resolve().parent.parent / "data"
DEMO_SCHEMA = "demo"


def _database_url() -> str:
    url = os.environ.get("DATABASE_URL", "").strip()
    if url:
        if url.startswith("postgres://"):
            url = "postgresql://" + url[len("postgres://"):]
        if url.startswith("postgresql://"):
            url = "postgresql+psycopg://" + url[len("postgresql://"):]
        return url
    if os.environ.get("VERCEL"):
        raise RuntimeError("DATABASE_URL must be set when running on Vercel")
    DATA_DIR.mkdir(exist_ok=True)
    return f"sqlite:///{Path(os.environ.get('KF_DB_PATH', DATA_DIR / 'finance.db'))}"


def _sqlite_engine(url: str) -> Engine:
    sqlite_engine = create_engine(url, connect_args={"check_same_thread": False})

    @event.listens_for(sqlite_engine, "connect")
    def _enable_foreign_keys(dbapi_connection, _record) -> None:
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()

    return sqlite_engine


DATABASE_URL = _database_url()
IS_SQLITE = DATABASE_URL.startswith("sqlite")

if IS_SQLITE:
    engine = _sqlite_engine(DATABASE_URL)
    demo_engine = _sqlite_engine(f"sqlite:///{Path(os.environ.get('KF_DEMO_DB_PATH', DATA_DIR / 'sample.db'))}")
else:
    engine = create_engine(DATABASE_URL, poolclass=NullPool, pool_pre_ping=True)
    demo_engine = engine.execution_options(schema_translate_map={None: DEMO_SCHEMA})

_ready: set[str] = set()


def init_db() -> None:
    if "live" not in _ready:
        SQLModel.metadata.create_all(engine)
        _ready.add("live")


def init_demo_db() -> None:
    if "demo" in _ready:
        return
    from app.services.demo import has_data, seed

    if not IS_SQLITE:
        with engine.begin() as conn:
            conn.execute(text(f"CREATE SCHEMA IF NOT EXISTS {DEMO_SCHEMA}"))
    SQLModel.metadata.create_all(demo_engine)
    with Session(demo_engine) as session:
        if not IS_SQLITE:
            session.execute(text("SELECT pg_advisory_xact_lock(724001)"))
        if not has_data(session):
            seed(session, date.today())
        else:
            session.commit()
    _ready.add("demo")


def get_session(x_data_mode: str | None = Header(default=None)) -> Iterator[Session]:
    if x_data_mode == "demo":
        init_demo_db()
        bind = demo_engine
    else:
        init_db()
        bind = engine
    with Session(bind) as session:
        yield session
