from datetime import date

from app.models import LoanStatus, PaymentKind
from app.schemas import MonthState
from app.services.ledger import LoanTerms, PaymentRecord, summarize

TERMS = LoanTerms(principal=100000, interest_rate=2, start_date=date(2026, 1, 10))


def interest(on: date, amount: float) -> PaymentRecord:
    return PaymentRecord(paid_on=on, amount=amount, kind=PaymentKind.interest)


def principal(on: date, amount: float) -> PaymentRecord:
    return PaymentRecord(paid_on=on, amount=amount, kind=PaymentKind.principal)


def test_no_payments_counts_every_elapsed_month_as_pending():
    summary, schedule = summarize(TERMS, [], date(2026, 4, 15))
    assert summary.months_elapsed == 3
    assert summary.months_pending == 3
    assert summary.interest_pending == 6000
    assert schedule[-1].state == MonthState.upcoming


def test_payments_fill_oldest_month_first():
    summary, schedule = summarize(TERMS, [interest(date(2026, 3, 1), 3000)], date(2026, 4, 15))
    assert [r.state for r in schedule[:3]] == [MonthState.paid, MonthState.partial, MonthState.pending]
    assert summary.months_pending == 2
    assert summary.interest_pending == 3000


def test_principal_repayment_reduces_later_interest():
    payments = [principal(date(2026, 2, 10), 50000)]
    summary, schedule = summarize(TERMS, payments, date(2026, 3, 15))
    assert schedule[0].interest_due == 2000
    assert schedule[1].interest_due == 1000
    assert summary.principal_outstanding == 50000
    assert summary.monthly_interest == 1000


def test_fully_repaid_loan_stops_accruing():
    payments = [interest(date(2026, 2, 10), 2000), principal(date(2026, 2, 10), 100000)]
    summary, schedule = summarize(TERMS, payments, date(2026, 8, 1))
    assert len(schedule) == 1
    assert summary.months_pending == 0
    assert summary.principal_outstanding == 0


def test_advance_payment_is_reported_as_credit():
    summary, _ = summarize(TERMS, [interest(date(2026, 1, 20), 5000)], date(2026, 2, 15))
    assert summary.months_pending == 0
    assert summary.advance_credit == 1000


def test_closed_loan_has_no_upcoming_month():
    terms = LoanTerms(principal=1000, interest_rate=1, start_date=date(2026, 1, 10), status=LoanStatus.closed)
    _, schedule = summarize(terms, [], date(2026, 2, 15))
    assert all(r.state != MonthState.upcoming for r in schedule)
