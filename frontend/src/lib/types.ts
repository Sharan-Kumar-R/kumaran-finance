export type PaymentKind = "interest" | "principal"
export type LoanStatus = "active" | "closed"
export type MonthState = "paid" | "partial" | "pending" | "upcoming"
export type DebtKind = "home" | "education" | "vehicle" | "gold" | "personal" | "other"

export interface LoanSummary {
  principal_outstanding: number
  principal_repaid: number
  monthly_interest: number
  expected_monthly: number
  interest_accrued: number
  interest_paid: number
  interest_pending: number
  interest_till_date: number
  advance_credit: number
  months_elapsed: number
  months_pending: number
  last_payment_on: string | null
  next_due_date: string | null
  pronote_expiry: string | null
  pronote_days_left: number | null
}

export interface Loan {
  id: number
  borrower_id: number
  borrower_name: string
  borrower_phone: string | null
  principal: number
  interest_rate: number
  start_date: string
  pronote_date: string | null
  collateral: string | null
  notes: string | null
  status: LoanStatus
  summary: LoanSummary
}

export interface Payment {
  id: number
  loan_id: number
  paid_on: string
  amount: number
  kind: PaymentKind
  note: string | null
}

export interface MonthRow {
  index: number
  period_start: string
  due_date: string
  principal_base: number
  interest_due: number
  interest_paid: number
  state: MonthState
}

export interface LoanDetail extends Loan {
  payments: Payment[]
  schedule: MonthRow[]
}

export interface Borrower {
  id: number
  name: string
  phone: string | null
  address: string | null
  notes: string | null
  loan_count: number
  active_loans: number
  total_given: number
  principal_outstanding: number
  interest_pending: number
  months_pending: number
}

export interface BorrowerDetail extends Borrower {
  loans: Loan[]
}

export interface DebtSummary {
  emi: number
  capitalised_interest: number
  outstanding: number
  principal_repaid: number
  interest_paid: number
  total_interest: number
  emis_paid: number
  emis_total: number
  emis_left: number
  next_emi_date: string | null
  end_date: string | null
  in_moratorium: boolean
  progress: number
}

export interface Debt {
  id: number
  lender: string
  kind: DebtKind
  account_ref: string | null
  principal: number
  annual_rate: number
  tenure_months: number
  disbursed_on: string
  emi_start_date: string
  emi_override: number | null
  status: LoanStatus
  notes: string | null
  summary: DebtSummary
}

export interface Prepayment {
  id: number
  debt_id: number
  paid_on: string
  amount: number
  note: string | null
}

export interface EmiRow {
  index: number
  due_date: string
  opening_balance: number
  emi: number
  interest: number
  principal: number
  prepayment: number
  closing_balance: number
  paid: boolean
}

export interface DebtDetail extends Debt {
  prepayments: Prepayment[]
  schedule: EmiRow[]
}

export interface Dashboard {
  borrower_count: number
  active_loans: number
  total_given: number
  principal_outstanding: number
  interest_collected: number
  interest_pending: number
  expected_monthly_interest: number
  collected_this_month: number
  overdue: Loan[]
  debt_count: number
  debt_outstanding: number
  monthly_emi: number
  next_emis: Debt[]
  net_monthly: number
  net_worth_position: number
}

export interface BorrowerInput {
  name: string
  phone?: string | null
  address?: string | null
  notes?: string | null
}

export interface LoanInput {
  borrower_id: number
  principal: number
  interest_rate: number
  start_date: string
  advance_interest?: boolean
  pronote_date?: string | null
  collateral?: string | null
  notes?: string | null
}

export type LoanUpdate = Partial<Omit<LoanInput, "borrower_id" | "advance_interest">> & { status?: LoanStatus }

export interface PaymentInput {
  paid_on: string
  amount: number
  kind: PaymentKind
  note?: string | null
  split_extra?: boolean
}

export interface DebtInput {
  lender: string
  kind: DebtKind
  account_ref?: string | null
  principal: number
  annual_rate: number
  tenure_months: number
  disbursed_on: string
  emi_start_date: string
  emi_override?: number | null
  notes?: string | null
}

export type DebtUpdate = Partial<DebtInput> & { status?: LoanStatus }

export interface PrepaymentInput {
  paid_on: string
  amount: number
  note?: string | null
}
