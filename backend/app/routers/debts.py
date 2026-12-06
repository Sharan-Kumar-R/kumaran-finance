from fastapi import APIRouter, status
from sqlmodel import select

from app.models import Debt, DebtPrepayment
from app.routers.deps import SessionDep, TodayDep, get_or_404
from app.schemas import DebtDetail, DebtIn, DebtOut, DebtUpdate, PrepaymentIn, PrepaymentOut
from app.services.views import debt_detail, debt_out

router = APIRouter(prefix="/api/debts", tags=["debts"])


@router.get("", response_model=list[DebtOut])
def list_debts(session: SessionDep, today: TodayDep):
    return [debt_out(d, today) for d in session.exec(select(Debt).order_by(Debt.disbursed_on)).all()]


@router.post("", response_model=DebtOut, status_code=status.HTTP_201_CREATED)
def create_debt(payload: DebtIn, session: SessionDep, today: TodayDep):
    debt = Debt(**payload.model_dump())
    session.add(debt)
    session.commit()
    session.refresh(debt)
    return debt_out(debt, today)


@router.get("/{debt_id}", response_model=DebtDetail)
def get_debt(debt_id: int, session: SessionDep, today: TodayDep):
    return debt_detail(get_or_404(session, Debt, debt_id), today)


@router.patch("/{debt_id}", response_model=DebtOut)
def update_debt(debt_id: int, payload: DebtUpdate, session: SessionDep, today: TodayDep):
    debt = get_or_404(session, Debt, debt_id)
    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(debt, key, value)
    session.add(debt)
    session.commit()
    session.refresh(debt)
    return debt_out(debt, today)


@router.delete("/{debt_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_debt(debt_id: int, session: SessionDep):
    session.delete(get_or_404(session, Debt, debt_id))
    session.commit()


@router.post("/{debt_id}/prepayments", response_model=PrepaymentOut, status_code=status.HTTP_201_CREATED)
def add_prepayment(debt_id: int, payload: PrepaymentIn, session: SessionDep):
    get_or_404(session, Debt, debt_id)
    item = DebtPrepayment(debt_id=debt_id, **payload.model_dump())
    session.add(item)
    session.commit()
    session.refresh(item)
    return PrepaymentOut.model_validate(item, from_attributes=True)


@router.delete("/prepayments/{prepayment_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_prepayment(prepayment_id: int, session: SessionDep):
    session.delete(get_or_404(session, DebtPrepayment, prepayment_id))
    session.commit()
