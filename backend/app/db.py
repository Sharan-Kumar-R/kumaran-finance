import os
from pathlib import Path
from typing import Iterator

from sqlalchemy import event
from sqlalchemy.pool import NullPool
from sqlmodel import Session, SQLModel, create_engine

DATA_DIR = Path(__file__).resolve().parent.parent / "data"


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


DATABASE_URL = _database_url()
IS_SQLITE = DATABASE_URL.startswith("sqlite")

if IS_SQLITE:
    engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})

    @event.listens_for(engine, "connect")
    def _enable_foreign_keys(dbapi_connection, _record) -> None:
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()
else:
    engine = create_engine(DATABASE_URL, poolclass=NullPool, pool_pre_ping=True)

_initialised = False


def init_db() -> None:
    global _initialised
    if not _initialised:
        SQLModel.metadata.create_all(engine)
        _initialised = True


def get_session() -> Iterator[Session]:
    init_db()
    with Session(engine) as session:
        yield session
