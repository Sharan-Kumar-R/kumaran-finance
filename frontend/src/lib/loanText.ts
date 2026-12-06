import type { TranslationKey } from "@/i18n/en"
import type { Loan } from "@/lib/types"

type T = (key: TranslationKey, vars?: Record<string, string | number>) => string

export const loanTerms = (t: T, loan: Loan) => t("perMonthRate", { r: loan.interest_rate })

export function whatsappLink(phone: string, text: string) {
  const digits = phone.replace(/\D/g, "")
  const full = digits.length === 10 ? `91${digits}` : digits
  return `https://wa.me/${full}?text=${encodeURIComponent(text)}`
}
