import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

import { useI18n } from "@/i18n/LanguageProvider"
import { api } from "@/lib/api"

export const keys = {
  dashboard: ["dashboard"] as const,
  borrowers: ["borrowers"] as const,
  borrower: (id: number) => ["borrowers", id] as const,
  loans: ["loans"] as const,
  loan: (id: number) => ["loans", id] as const,
  debts: ["debts"] as const,
  debt: (id: number) => ["debts", id] as const,
}

export const useDashboard = () => useQuery({ queryKey: keys.dashboard, queryFn: api.dashboard })
export const useBorrowers = () => useQuery({ queryKey: keys.borrowers, queryFn: api.borrowers })
export const useBorrower = (id: number) => useQuery({ queryKey: keys.borrower(id), queryFn: () => api.borrower(id) })
export const useLoans = () => useQuery({ queryKey: keys.loans, queryFn: api.loans })
export const useLoan = (id: number | null) =>
  useQuery({ queryKey: keys.loan(id ?? 0), queryFn: () => api.loan(id as number), enabled: id !== null })
export const useDebts = () => useQuery({ queryKey: keys.debts, queryFn: api.debts })
export const useDebt = (id: number | null) =>
  useQuery({ queryKey: keys.debt(id ?? 0), queryFn: () => api.debt(id as number), enabled: id !== null })

export function useFinanceMutation<TArgs, TResult>(fn: (args: TArgs) => Promise<TResult>, successMessage?: string) {
  const client = useQueryClient()
  const { t } = useI18n()
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      client.invalidateQueries()
      if (successMessage) toast.success(successMessage)
    },
    onError: (error: Error) => toast.error(error.message || t("somethingWrong")),
  })
}
