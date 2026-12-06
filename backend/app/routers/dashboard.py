from fastapi import APIRouter
from sqlmodel import select

from app.models import Borrower, Debt, Loan, LoanStatus, Payment
from app.routers.deps import SessionDep, TodayDep
from app.schemas import DashboardOut
from app.services.views import debt_out, loan_out

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])


@router.get("", response_model=DashboardOut)
def dashboard(session: SessionDep, today: TodayDep):
    loans = [loan_out(l, today) for l in session.exec(select(Loan)).all()]
    active = [l for l in loans if l.status == LoanStatus.active]
    month_start = today.replace(day=1)
    collected_this_month = sum(
        p.amount for p in session.exec(select(Payment).where(Payment.paid_on >= month_start, Payment.paid_on <= today)).all()
    )
    overdue = sorted(
        (l for l in active if l.summary.months_pending > 0),
        key=lambda l: (-l.summary.months_pending, -l.summary.interest_pending),
    )
    debts = [debt_out(d, today) for d in session.exec(select(Debt)).all()]
    active_debts = [d for d in debts if d.status == LoanStatus.active and d.summary.outstanding > 0]
    monthly_emi = sum(d.summary.emi for d in active_debts if not d.summary.in_moratorium)
    expected = sum(l.summary.expected_monthly for l in active)
    lent_out = sum(l.summary.principal_outstanding for l in loans)
    debt_outstanding = sum(d.summary.outstanding for d in debts)

    return DashboardOut(
        borrower_count=len(session.exec(select(Borrower.id)).all()),
        active_loans=len(active),
        total_given=round(sum(l.principal for l in loans), 2),
        principal_outstanding=round(lent_out, 2),
        interest_collected=round(sum(l.summary.interest_paid for l in loans), 2),
        interest_pending=round(sum(l.summary.interest_pending for l in loans), 2),
        expected_monthly_interest=round(expected, 2),
        collected_this_month=round(collected_this_month, 2),
        overdue=overdue,
        debt_count=len(active_debts),
        debt_outstanding=round(debt_outstanding, 2),
        monthly_emi=round(monthly_emi, 2),
        next_emis=sorted((d for d in active_debts if d.summary.next_emi_date), key=lambda d: d.summary.next_emi_date)[:5],
        net_monthly=round(expected - monthly_emi, 2),
        net_worth_position=round(lent_out - debt_outstanding, 2),
    )
