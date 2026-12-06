from dataclasses import dataclass
from datetime import date
from typing import Iterable, Optional

from dateutil.relativedelta import relativedelta

from app.models import LoanStatus, PaymentKind
from app.schemas import LoanSummary, MonthRow, MonthState

EPSILON = 0.005
MAX_MONTHS = 1200
PRONOTE_VALIDITY_YEARS = 3


@dataclass(frozen=True)
class PaymentRecord:
    paid_on: date
    amount: float
    kind: PaymentKind


@dataclass(frozen=True)
class LoanTerms:
    principal: float
    interest_rate: float
    start_date: date
    status: LoanStatus = LoanStatus.active
    pronote_date: Optional[date] = None


def _money(value: float) -> float:
    return round(value + 0.0, 2)


def _state(due: float, allocated: float, due_date: date, today: date) -> MonthState:
    if due <= EPSILON or allocated >= due - EPSILON:
        return MonthState.paid
    if due_date > today:
        return MonthState.upcoming if allocated <= EPSILON else MonthState.partial
    return MonthState.partial if allocated > EPSILON else MonthState.pending


def _principal_repaid_by(payments: list[PaymentRecord], cutoff: date) -> float:
    return sum(p.amount for p in payments if p.kind == PaymentKind.principal and p.paid_on <= cutoff)


def build_schedule(terms: LoanTerms, payments: Iterable[PaymentRecord], today: date) -> list[MonthRow]:
    """Monthly vatti periods; interest payments fill the oldest month first."""
    records = sorted(payments, key=lambda p: p.paid_on)
    pool = sum(p.amount for p in records if p.kind == PaymentKind.interest)

    rows: list[MonthRow] = []
    for index in range(MAX_MONTHS):
        period_start = terms.start_date + relativedelta(months=index)
        due_date = terms.start_date + relativedelta(months=index + 1)
        if period_start > today:
            break
        if terms.status == LoanStatus.closed and due_date > today:
            break
        base = max(terms.principal - _principal_repaid_by(records, period_start), 0.0)
        if base <= EPSILON:
            break
        due = _money(base * terms.interest_rate / 100)
        allocated = min(pool, due)
        pool -= allocated
        rows.append(
            MonthRow(
                index=index + 1,
                period_start=period_start,
                due_date=due_date,
                principal_base=_money(base),
                interest_due=due,
                interest_paid=_money(allocated),
                state=_state(due, allocated, due_date, today),
            )
        )
    return rows


def _pronote(terms: LoanTerms, outstanding: float, today: date) -> tuple[Optional[date], Optional[int]]:
    if terms.status != LoanStatus.active or outstanding <= EPSILON:
        return None, None
    expiry = (terms.pronote_date or terms.start_date) + relativedelta(years=PRONOTE_VALIDITY_YEARS)
    return expiry, (expiry - today).days


def summarize(terms: LoanTerms, payments: Iterable[PaymentRecord], today: date) -> tuple[LoanSummary, list[MonthRow]]:
    records = list(payments)
    schedule = build_schedule(terms, records, today)
    principal_repaid = min(_principal_repaid_by(records, today), terms.principal)
    outstanding = max(terms.principal - principal_repaid, 0.0)
    interest_paid = sum(p.amount for p in records if p.kind == PaymentKind.interest)
    due_rows = [r for r in schedule if r.due_date <= today]
    accrued = sum(r.interest_due for r in due_rows)
    paid_toward_due = sum(r.interest_paid for r in due_rows)
    allocated_total = sum(r.interest_paid for r in schedule)

    next_due: Optional[date] = next((r.due_date for r in schedule if r.state != MonthState.paid), None)
    if next_due is None and outstanding > EPSILON and terms.status == LoanStatus.active:
        next_due = schedule[-1].due_date + relativedelta(months=1) if schedule else terms.start_date + relativedelta(months=1)
    monthly = outstanding * terms.interest_rate / 100
    expiry, days_left = _pronote(terms, outstanding, today)
    till_date = sum(r.interest_due - r.interest_paid for r in schedule if r.period_start <= today)

    summary = LoanSummary(
        principal_outstanding=_money(outstanding),
        principal_repaid=_money(principal_repaid),
        monthly_interest=_money(monthly),
        expected_monthly=_money(monthly if terms.status == LoanStatus.active else 0.0),
        interest_accrued=_money(accrued),
        interest_paid=_money(interest_paid),
        interest_pending=_money(max(accrued - paid_toward_due, 0.0)),
        interest_till_date=_money(max(till_date, 0.0)),
        advance_credit=_money(max(interest_paid - allocated_total, 0.0)),
        months_elapsed=len(due_rows),
        months_pending=sum(1 for r in due_rows if r.state != MonthState.paid),
        last_payment_on=max((p.paid_on for p in records), default=None),
        next_due_date=next_due,
        pronote_expiry=expiry,
        pronote_days_left=days_left,
    )
    return summary, schedule


def split_payment(terms: LoanTerms, payments: Iterable[PaymentRecord], amount: float, paid_on: date) -> tuple[float, float]:
    """Interest owed up to and including the running month is cleared first; the rest reduces principal."""
    summary, _ = summarize(terms, payments, paid_on)
    interest_part = min(amount, summary.interest_till_date)
    principal_part = min(amount - interest_part, summary.principal_outstanding)
    return _money(amount - principal_part), _money(principal_part)
