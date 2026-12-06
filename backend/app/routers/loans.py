from fastapi import APIRouter, status
from sqlmodel import select

from app.models import Borrower, Loan, Payment, PaymentKind
from app.routers.deps import SessionDep, TodayDep, get_or_404
from app.schemas import LoanDetail, LoanIn, LoanOut, LoanUpdate, PaymentCreate, PaymentOut
from app.services.ledger import split_payment
from app.services.views import loan_detail, loan_out, records_for, terms_for

router = APIRouter(prefix="/api/loans", tags=["loans"])


@router.get("", response_model=list[LoanOut])
def list_loans(session: SessionDep, today: TodayDep):
    loans = session.exec(select(Loan).order_by(Loan.start_date.desc())).all()
    return [loan_out(l, today) for l in loans]


@router.post("", response_model=LoanOut, status_code=status.HTTP_201_CREATED)
def create_loan(payload: LoanIn, session: SessionDep, today: TodayDep):
    get_or_404(session, Borrower, payload.borrower_id)
    loan = Loan(**payload.model_dump(exclude={"advance_interest"}))
    session.add(loan)
    session.flush()
    if payload.advance_interest and loan.interest_rate > 0:
        session.add(
            Payment(
                loan_id=loan.id,
                paid_on=loan.start_date,
                amount=round(loan.principal * loan.interest_rate / 100, 2),
                kind=PaymentKind.interest,
                note="Advance interest",
            )
        )
    session.commit()
    session.refresh(loan)
    return loan_out(loan, today)


@router.get("/{loan_id}", response_model=LoanDetail)
def get_loan(loan_id: int, session: SessionDep, today: TodayDep):
    return loan_detail(get_or_404(session, Loan, loan_id), today)


@router.patch("/{loan_id}", response_model=LoanOut)
def update_loan(loan_id: int, payload: LoanUpdate, session: SessionDep, today: TodayDep):
    loan = get_or_404(session, Loan, loan_id)
    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(loan, key, value)
    session.add(loan)
    session.commit()
    session.refresh(loan)
    return loan_out(loan, today)


@router.delete("/{loan_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_loan(loan_id: int, session: SessionDep):
    session.delete(get_or_404(session, Loan, loan_id))
    session.commit()


@router.post("/{loan_id}/payments", response_model=list[PaymentOut], status_code=status.HTTP_201_CREATED)
def add_payment(loan_id: int, payload: PaymentCreate, session: SessionDep):
    loan = get_or_404(session, Loan, loan_id)
    base = payload.model_dump(exclude={"split_extra", "amount", "kind"})
    if payload.split_extra and payload.kind == PaymentKind.interest:
        interest_part, principal_part = split_payment(terms_for(loan), records_for(loan), payload.amount, payload.paid_on)
        parts = [(interest_part, PaymentKind.interest), (principal_part, PaymentKind.principal)]
    else:
        parts = [(payload.amount, payload.kind)]
    created = [Payment(loan_id=loan_id, amount=amount, kind=kind, **base) for amount, kind in parts if amount > 0]
    session.add_all(created)
    session.commit()
    for p in created:
        session.refresh(p)
    return [PaymentOut.model_validate(p, from_attributes=True) for p in created]
