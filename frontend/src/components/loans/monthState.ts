import type { TranslationKey } from "@/i18n/en"
import type { MonthState } from "@/lib/types"

export const monthTone: Record<MonthState, string> = {
  paid: "bg-success-soft text-success",
  partial: "bg-warning-soft text-warning",
  pending: "bg-danger-soft text-danger",
  upcoming: "bg-muted text-muted-foreground",
}

export const monthText: Record<MonthState, TranslationKey> = {
  paid: "paid",
  partial: "partPaid",
  pending: "notPaid",
  upcoming: "running",
}
