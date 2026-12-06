import type {
  Borrower,
  BorrowerDetail,
  BorrowerInput,
  Dashboard,
  Debt,
  DebtDetail,
  DebtInput,
  DebtUpdate,
  Loan,
  LoanDetail,
  LoanInput,
  LoanUpdate,
  Payment,
  PaymentInput,
  Prepayment,
  PrepaymentInput,
} from "@/lib/types"
import { clearToken, getToken, isSampleMode } from "@/lib/session"

const BASE = import.meta.env.VITE_API_URL ?? ""

export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const token = getToken()
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(isSampleMode() ? { "X-Data-Mode": "demo" } : {}),
    },
  })
  if (res.status === 401 && token && !path.startsWith("/api/auth/")) clearToken()
  if (!res.ok) {
    let message = res.statusText
    try {
      const body = await res.json()
      message = typeof body.detail === "string"
        ? body.detail
        : Array.isArray(body.detail)
          ? body.detail.map((d: { msg?: string }) => d.msg?.replace(/^Value error, /, "")).filter(Boolean).join(". ")
          : res.statusText
    } catch {
      message = res.statusText
    }
    throw new ApiError(res.status, message)
  }
  return (res.status === 204 ? undefined : await res.json()) as T
}

const json = (body: unknown) => JSON.stringify(body)

export const api = {
  authStatus: () => request<{ enabled: boolean }>("/api/auth/status"),
  login: (username: string, password: string) =>
    request<{ token: string; username: string; expires_at: number }>("/api/auth/login", {
      method: "POST",
      body: json({ username, password }),
    }),
  dashboard: () => request<Dashboard>("/api/dashboard"),
  borrowers: () => request<Borrower[]>("/api/borrowers"),
  borrower: (id: number) => request<BorrowerDetail>(`/api/borrowers/${id}`),
  createBorrower: (data: BorrowerInput) => request<Borrower>("/api/borrowers", { method: "POST", body: json(data) }),
  updateBorrower: (id: number, data: BorrowerInput) =>
    request<Borrower>(`/api/borrowers/${id}`, { method: "PUT", body: json(data) }),
  deleteBorrower: (id: number) => request<void>(`/api/borrowers/${id}`, { method: "DELETE" }),
  loans: () => request<Loan[]>("/api/loans"),
  loan: (id: number) => request<LoanDetail>(`/api/loans/${id}`),
  createLoan: (data: LoanInput) => request<Loan>("/api/loans", { method: "POST", body: json(data) }),
  updateLoan: (id: number, data: LoanUpdate) =>
    request<Loan>(`/api/loans/${id}`, { method: "PATCH", body: json(data) }),
  deleteLoan: (id: number) => request<void>(`/api/loans/${id}`, { method: "DELETE" }),
  addPayment: (loanId: number, data: PaymentInput) =>
    request<Payment[]>(`/api/loans/${loanId}/payments`, { method: "POST", body: json(data) }),
  deletePayment: (id: number) => request<void>(`/api/payments/${id}`, { method: "DELETE" }),
  debts: () => request<Debt[]>("/api/debts"),
  debt: (id: number) => request<DebtDetail>(`/api/debts/${id}`),
  createDebt: (data: DebtInput) => request<Debt>("/api/debts", { method: "POST", body: json(data) }),
  updateDebt: (id: number, data: DebtUpdate) => request<Debt>(`/api/debts/${id}`, { method: "PATCH", body: json(data) }),
  deleteDebt: (id: number) => request<void>(`/api/debts/${id}`, { method: "DELETE" }),
  addPrepayment: (debtId: number, data: PrepaymentInput) =>
    request<Prepayment>(`/api/debts/${debtId}/prepayments`, { method: "POST", body: json(data) }),
  deletePrepayment: (id: number) => request<void>(`/api/debts/prepayments/${id}`, { method: "DELETE" }),
}
