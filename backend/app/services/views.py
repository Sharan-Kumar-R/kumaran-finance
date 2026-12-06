from datetime import date

from app.models import Borrower, Debt, Loan, LoanStatus
from app.schemas import (
    BorrowerDetail,
    BorrowerOut,
    DebtDetail,
    DebtOut,
    LoanDetail,
    LoanOut,
    PaymentOut,
    PrepaymentOut,
)
from app.services.emi import DebtTerms, Prepayment, summarize_debt
from app.services.ledger import LoanTerms, PaymentRecord, summarize


def terms_for(loan: Loan) -> LoanTerms:
    return LoanTerms(
        principal=loan.principal,
        interest_rate=loan.interest_rate,
        start_date=loan.start_date,
        status=loan.status,
        pronote_date=loan.pronote_date,
    )


def records_for(loan: Loan) -> list[PaymentRecord]:
    return [PaymentRecord(paid_on=p.paid_on, amount=p.amount, kind=p.kind) for p in loan.payments]


def _loan_fields(loan: Loan) -> dict:
    return {
        "id": loan.id,
        "borrower_id": loan.borrower_id,
        "borrower_name": loan.borrower.name if loan.borrower else "",
        "borrower_phone": loan.borrower.phone if loan.borrower else None,
        "principal": loan.principal,
        "interest_rate": loan.interest_rate,
        "start_date": loan.start_date,
        "pronote_date": loan.pronote_date,
        "collateral": loan.collateral,
        "notes": loan.notes,
        "status": loan.status,
    }


def loan_out(loan: Loan, today: date) -> LoanOut:
    summary, _ = summarize(terms_for(loan), records_for(loan), today)
    return LoanOut(**_loan_fields(loan), summary=summary)


def loan_detail(loan: Loan, today: date) -> LoanDetail:
    summary, schedule = summarize(terms_for(loan), records_for(loan), today)
    payments = sorted(loan.payments, key=lambda p: (p.paid_on, p.id), reverse=True)
    return LoanDetail(
        **_loan_fields(loan),
        summary=summary,
        payments=[PaymentOut.model_validate(p, from_attributes=True) for p in payments],
        schedule=schedule,
    )


def _borrower_fields(borrower: Borrower, loans: list[LoanOut]) -> dict:
    return {
        "id": borrower.id,
        "name": borrower.name,
        "phone": borrower.phone,
        "address": borrower.address,
        "notes": borrower.notes,
        "loan_count": len(loans),
        "active_loans": sum(1 for l in loans if l.status == LoanStatus.active),
        "total_given": round(sum(l.principal for l in loans), 2),
        "principal_outstanding": round(sum(l.summary.principal_outstanding for l in loans), 2),
        "interest_pending": round(sum(l.summary.interest_pending for l in loans), 2),
        "months_pending": max((l.summary.months_pending for l in loans), default=0),
    }


def borrower_out(borrower: Borrower, today: date) -> BorrowerOut:
    loans = [loan_out(l, today) for l in borrower.loans]
    return BorrowerOut(**_borrower_fields(borrower, loans))


def borrower_detail(borrower: Borrower, today: date) -> BorrowerDetail:
    loans = sorted((loan_out(l, today) for l in borrower.loans), key=lambda l: l.start_date, reverse=True)
    return BorrowerDetail(**_borrower_fields(borrower, loans), loans=loans)


def _debt_terms(debt: Debt) -> DebtTerms:
    return DebtTerms(
        principal=debt.principal,
        annual_rate=debt.annual_rate,
        tenure_months=debt.tenure_months,
        disbursed_on=debt.disbursed_on,
        emi_start_date=debt.emi_start_date,
        emi_override=debt.emi_override,
        status=debt.status,
    )


def _debt_fields(debt: Debt) -> dict:
    return {
        "id": debt.id,
        "lender": debt.lender,
        "kind": debt.kind,
        "account_ref": debt.account_ref,
        "principal": debt.principal,
        "annual_rate": debt.annual_rate,
        "tenure_months": debt.tenure_months,
        "disbursed_on": debt.disbursed_on,
        "emi_start_date": debt.emi_start_date,
        "emi_override": debt.emi_override,
        "status": debt.status,
        "notes": debt.notes,
    }


def _prepayments(debt: Debt) -> list[Prepayment]:
    return [Prepayment(paid_on=p.paid_on, amount=p.amount) for p in debt.prepayments]


def debt_out(debt: Debt, today: date) -> DebtOut:
    summary, _ = summarize_debt(_debt_terms(debt), _prepayments(debt), today)
    return DebtOut(**_debt_fields(debt), summary=summary)


def debt_detail(debt: Debt, today: date) -> DebtDetail:
    summary, schedule = summarize_debt(_debt_terms(debt), _prepayments(debt), today)
    prepayments = sorted(debt.prepayments, key=lambda p: (p.paid_on, p.id), reverse=True)
    return DebtDetail(
        **_debt_fields(debt),
        summary=summary,
        prepayments=[PrepaymentOut.model_validate(p, from_attributes=True) for p in prepayments],
        schedule=schedule,
    )
