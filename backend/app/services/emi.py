from dataclasses import dataclass
from datetime import date
from typing import Iterable, Optional

from dateutil.relativedelta import relativedelta

from app.models import LoanStatus
from app.schemas import DebtSummary, EmiRow

MAX_EMIS = 600
EPSILON = 0.01


@dataclass(frozen=True)
class DebtTerms:
    principal: float
    annual_rate: float
    tenure_months: int
    disbursed_on: date
    emi_start_date: date
    emi_override: Optional[float] = None
    status: LoanStatus = LoanStatus.active


@dataclass(frozen=True)
class Prepayment:
    paid_on: date
    amount: float


def _money(value: float) -> float:
    return round(value + 0.0, 2)


def capitalised_interest(terms: DebtTerms) -> float:
    """Simple interest during moratorium (e.g. education loan course period), added to principal at EMI start."""
    accrual_end = terms.emi_start_date - relativedelta(months=1)
    days = (accrual_end - terms.disbursed_on).days
    if days <= 0:
        return 0.0
    return terms.principal * terms.annual_rate / 100 * days / 365


def standard_emi(principal: float, annual_rate: float, months: int) -> float:
    r = annual_rate / 12 / 100
    if r == 0:
        return principal / months
    factor = (1 + r) ** months
    return principal * r * factor / (factor - 1)


def build_emi_schedule(terms: DebtTerms, prepayments: Iterable[Prepayment], today: date) -> tuple[float, float, list[EmiRow]]:
    """Reducing-balance amortisation; EMIs dated on or before today are treated as auto-debited."""
    capitalised = capitalised_interest(terms)
    balance = terms.principal + capitalised
    emi = terms.emi_override or standard_emi(balance, terms.annual_rate, terms.tenure_months)
    r = terms.annual_rate / 12 / 100
    pending_prepay = sorted(prepayments, key=lambda p: p.paid_on)

    rows: list[EmiRow] = []
    previous_due = terms.disbursed_on
    for index in range(MAX_EMIS):
        if balance <= EPSILON:
            break
        due = terms.emi_start_date + relativedelta(months=index)
        opening = balance
        prepaid = sum(p.amount for p in pending_prepay if previous_due < p.paid_on <= due)
        prepaid = min(prepaid, balance)
        balance -= prepaid
        if balance <= EPSILON:
            rows.append(EmiRow(index=index + 1, due_date=due, opening_balance=_money(opening), emi=0, interest=0, principal=0,
                               prepayment=_money(prepaid), closing_balance=0, paid=due <= today))
            break
        interest = balance * r
        payment = min(emi, balance + interest)
        principal_part = payment - interest
        balance = max(balance - principal_part, 0.0)
        rows.append(
            EmiRow(
                index=index + 1,
                due_date=due,
                opening_balance=_money(opening),
                emi=_money(payment),
                interest=_money(interest),
                principal=_money(principal_part),
                prepayment=_money(prepaid),
                closing_balance=_money(balance),
                paid=due <= today or terms.status == LoanStatus.closed,
            )
        )
        previous_due = due
    return emi, capitalised, rows


def summarize_debt(terms: DebtTerms, prepayments: Iterable[Prepayment], today: date) -> tuple[DebtSummary, list[EmiRow]]:
    records = list(prepayments)
    emi, capitalised, rows = build_emi_schedule(terms, records, today)
    paid_rows = [r for r in rows if r.paid]
    unpaid = [r for r in rows if not r.paid]

    applied_capital = terms.principal + (capitalised if today >= terms.emi_start_date else 0.0)
    if terms.status == LoanStatus.closed:
        outstanding = 0.0
    elif paid_rows:
        last_due = paid_rows[-1].due_date
        later_prepay = sum(p.amount for p in records if last_due < p.paid_on <= today)
        outstanding = max(paid_rows[-1].closing_balance - later_prepay, 0.0)
    else:
        outstanding = max(applied_capital - sum(p.amount for p in records if p.paid_on <= today), 0.0)

    emis_total = sum(1 for r in rows if r.emi > 0)
    emis_paid = sum(1 for r in paid_rows if r.emi > 0)
    summary = DebtSummary(
        emi=_money(emi),
        capitalised_interest=_money(capitalised),
        outstanding=_money(outstanding),
        principal_repaid=_money(max(applied_capital - outstanding, 0.0)),
        interest_paid=_money(sum(r.interest for r in paid_rows)),
        total_interest=_money(sum(r.interest for r in rows) + capitalised),
        emis_paid=emis_paid,
        emis_total=emis_total,
        emis_left=emis_total - emis_paid,
        next_emi_date=unpaid[0].due_date if unpaid and terms.status == LoanStatus.active else None,
        end_date=rows[-1].due_date if rows else None,
        in_moratorium=today < terms.emi_start_date,
        progress=round(emis_paid / emis_total, 4) if emis_total else 1.0,
    )
    return summary, rows
