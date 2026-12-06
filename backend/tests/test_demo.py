from datetime import date

from sqlalchemy.pool import StaticPool
from sqlmodel import Session, SQLModel, create_engine, select

from app.models import Borrower, Debt, Loan
from app.services.demo import has_data, seed


def test_seed_fills_empty_database():
    engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    SQLModel.metadata.create_all(engine)
    with Session(engine) as session:
        assert not has_data(session)
        seed(session, date(2026, 12, 6))
        assert has_data(session)
        assert len(session.exec(select(Borrower)).all()) == 50
        assert len(session.exec(select(Loan)).all()) == 50
        assert len(session.exec(select(Debt)).all()) == 3
