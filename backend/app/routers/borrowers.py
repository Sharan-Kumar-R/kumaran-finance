from fastapi import APIRouter, status
from sqlmodel import select

from app.models import Borrower
from app.routers.deps import SessionDep, TodayDep, get_or_404
from app.schemas import BorrowerDetail, BorrowerIn, BorrowerOut
from app.services.views import borrower_detail, borrower_out

router = APIRouter(prefix="/api/borrowers", tags=["borrowers"])


@router.get("", response_model=list[BorrowerOut])
def list_borrowers(session: SessionDep, today: TodayDep):
    borrowers = session.exec(select(Borrower).order_by(Borrower.name)).all()
    return [borrower_out(b, today) for b in borrowers]


@router.post("", response_model=BorrowerOut, status_code=status.HTTP_201_CREATED)
def create_borrower(payload: BorrowerIn, session: SessionDep, today: TodayDep):
    borrower = Borrower(**payload.model_dump())
    session.add(borrower)
    session.commit()
    session.refresh(borrower)
    return borrower_out(borrower, today)


@router.get("/{borrower_id}", response_model=BorrowerDetail)
def get_borrower(borrower_id: int, session: SessionDep, today: TodayDep):
    return borrower_detail(get_or_404(session, Borrower, borrower_id), today)


@router.put("/{borrower_id}", response_model=BorrowerOut)
def update_borrower(borrower_id: int, payload: BorrowerIn, session: SessionDep, today: TodayDep):
    borrower = get_or_404(session, Borrower, borrower_id)
    for key, value in payload.model_dump().items():
        setattr(borrower, key, value)
    session.add(borrower)
    session.commit()
    session.refresh(borrower)
    return borrower_out(borrower, today)


@router.delete("/{borrower_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_borrower(borrower_id: int, session: SessionDep):
    session.delete(get_or_404(session, Borrower, borrower_id))
    session.commit()
