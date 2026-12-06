from datetime import date, datetime, timezone
from enum import Enum
from typing import Optional

from sqlmodel import Field, Relationship, SQLModel


class PaymentKind(str, Enum):
    interest = "interest"
    principal = "principal"


class LoanStatus(str, Enum):
    active = "active"
    closed = "closed"


class DebtKind(str, Enum):
    home = "home"
    education = "education"
    vehicle = "vehicle"
    gold = "gold"
    personal = "personal"
    other = "other"


class Borrower(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    name: str = Field(index=True)
    phone: Optional[str] = None
    address: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

    loans: list["Loan"] = Relationship(
        back_populates="borrower",
        sa_relationship_kwargs={"cascade": "all, delete-orphan"},
    )


class Loan(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    borrower_id: int = Field(foreign_key="borrower.id", index=True, ondelete="CASCADE")
    principal: float
    interest_rate: float
    start_date: date
    pronote_date: Optional[date] = None
    collateral: Optional[str] = None
    notes: Optional[str] = None
    status: LoanStatus = LoanStatus.active
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

    borrower: Optional[Borrower] = Relationship(back_populates="loans")
    payments: list["Payment"] = Relationship(
        back_populates="loan",
        sa_relationship_kwargs={"cascade": "all, delete-orphan"},
    )


class Payment(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    loan_id: int = Field(foreign_key="loan.id", index=True, ondelete="CASCADE")
    paid_on: date
    amount: float
    kind: PaymentKind = PaymentKind.interest
    note: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

    loan: Optional[Loan] = Relationship(back_populates="payments")


class Debt(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    lender: str
    kind: DebtKind = DebtKind.other
    account_ref: Optional[str] = None
    principal: float
    annual_rate: float
    tenure_months: int
    disbursed_on: date
    emi_start_date: date
    emi_override: Optional[float] = None
    status: LoanStatus = LoanStatus.active
    notes: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

    prepayments: list["DebtPrepayment"] = Relationship(
        back_populates="debt",
        sa_relationship_kwargs={"cascade": "all, delete-orphan"},
    )


class DebtPrepayment(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    debt_id: int = Field(foreign_key="debt.id", index=True, ondelete="CASCADE")
    paid_on: date
    amount: float
    note: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

    debt: Optional[Debt] = Relationship(back_populates="prepayments")
