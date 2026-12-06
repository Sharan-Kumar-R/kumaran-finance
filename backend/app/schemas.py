from datetime import date
from enum import Enum
from typing import Optional

from pydantic import BaseModel, Field, model_validator

from app.models import DebtKind, LoanStatus, PaymentKind


class BorrowerIn(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    phone: Optional[str] = None
    address: Optional[str] = None
    notes: Optional[str] = None


class LoanIn(BaseModel):
    borrower_id: int
    principal: float = Field(gt=0)
    interest_rate: float = Field(ge=0, le=100)
    start_date: date
    advance_interest: bool = False
    pronote_date: Optional[date] = None
    collateral: Optional[str] = None
    notes: Optional[str] = None


class LoanUpdate(BaseModel):
    principal: Optional[float] = Field(default=None, gt=0)
    interest_rate: Optional[float] = Field(default=None, ge=0, le=100)
    start_date: Optional[date] = None
    pronote_date: Optional[date] = None
    collateral: Optional[str] = None
    notes: Optional[str] = None
    status: Optional[LoanStatus] = None


class PaymentIn(BaseModel):
    paid_on: date
    amount: float = Field(gt=0)
    kind: PaymentKind = PaymentKind.interest
    note: Optional[str] = None


class PaymentCreate(PaymentIn):
    split_extra: bool = False


class PaymentOut(PaymentIn):
    id: int
    loan_id: int


class MonthState(str, Enum):
    paid = "paid"
    partial = "partial"
    pending = "pending"
    upcoming = "upcoming"


class MonthRow(BaseModel):
    index: int
    period_start: date
    due_date: date
    principal_base: float
    interest_due: float
    interest_paid: float
    state: MonthState


class LoanSummary(BaseModel):
    principal_outstanding: float
    principal_repaid: float
    monthly_interest: float
    expected_monthly: float
    interest_accrued: float
    interest_paid: float
    interest_pending: float
    interest_till_date: float
    advance_credit: float
    months_elapsed: int
    months_pending: int
    last_payment_on: Optional[date]
    next_due_date: Optional[date]
    pronote_expiry: Optional[date] = None
    pronote_days_left: Optional[int] = None


class LoanOut(BaseModel):
    id: int
    borrower_id: int
    borrower_name: str
    borrower_phone: Optional[str]
    principal: float
    interest_rate: float
    start_date: date
    pronote_date: Optional[date]
    collateral: Optional[str]
    notes: Optional[str]
    status: LoanStatus
    summary: LoanSummary


class LoanDetail(LoanOut):
    payments: list[PaymentOut]
    schedule: list[MonthRow]


class BorrowerOut(BaseModel):
    id: int
    name: str
    phone: Optional[str]
    address: Optional[str]
    notes: Optional[str]
    loan_count: int
    active_loans: int
    total_given: float
    principal_outstanding: float
    interest_pending: float
    months_pending: int


class BorrowerDetail(BorrowerOut):
    loans: list[LoanOut]


class DebtIn(BaseModel):
    lender: str = Field(min_length=1, max_length=120)
    kind: DebtKind = DebtKind.other
    account_ref: Optional[str] = None
    principal: float = Field(gt=0)
    annual_rate: float = Field(ge=0, le=60)
    tenure_months: int = Field(gt=0, le=600)
    disbursed_on: date
    emi_start_date: date
    emi_override: Optional[float] = Field(default=None, gt=0)
    notes: Optional[str] = None

    @model_validator(mode="after")
    def _check_dates(self):
        if self.emi_start_date < self.disbursed_on:
            raise ValueError("First EMI date cannot be before the loan was taken")
        return self


class DebtUpdate(BaseModel):
    lender: Optional[str] = None
    kind: Optional[DebtKind] = None
    account_ref: Optional[str] = None
    principal: Optional[float] = Field(default=None, gt=0)
    annual_rate: Optional[float] = Field(default=None, ge=0, le=60)
    tenure_months: Optional[int] = Field(default=None, gt=0, le=600)
    disbursed_on: Optional[date] = None
    emi_start_date: Optional[date] = None
    emi_override: Optional[float] = Field(default=None, gt=0)
    notes: Optional[str] = None
    status: Optional[LoanStatus] = None


class PrepaymentIn(BaseModel):
    paid_on: date
    amount: float = Field(gt=0)
    note: Optional[str] = None


class PrepaymentOut(PrepaymentIn):
    id: int
    debt_id: int


class EmiRow(BaseModel):
    index: int
    due_date: date
    opening_balance: float
    emi: float
    interest: float
    principal: float
    prepayment: float
    closing_balance: float
    paid: bool


class DebtSummary(BaseModel):
    emi: float
    capitalised_interest: float
    outstanding: float
    principal_repaid: float
    interest_paid: float
    total_interest: float
    emis_paid: int
    emis_total: int
    emis_left: int
    next_emi_date: Optional[date]
    end_date: Optional[date]
    in_moratorium: bool
    progress: float


class DebtOut(BaseModel):
    id: int
    lender: str
    kind: DebtKind
    account_ref: Optional[str]
    principal: float
    annual_rate: float
    tenure_months: int
    disbursed_on: date
    emi_start_date: date
    emi_override: Optional[float]
    status: LoanStatus
    notes: Optional[str]
    summary: DebtSummary


class DebtDetail(DebtOut):
    prepayments: list[PrepaymentOut]
    schedule: list[EmiRow]


class DashboardOut(BaseModel):
    borrower_count: int
    active_loans: int
    total_given: float
    principal_outstanding: float
    interest_collected: float
    interest_pending: float
    expected_monthly_interest: float
    collected_this_month: float
    overdue: list[LoanOut]
    debt_count: int
    debt_outstanding: float
    monthly_emi: float
    next_emis: list[DebtOut]
    net_monthly: float
    net_worth_position: float
