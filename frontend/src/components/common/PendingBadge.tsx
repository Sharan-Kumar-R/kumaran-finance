import { AlertTriangle, CheckCircle2, Lock } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { useI18n } from "@/i18n/LanguageProvider"
import type { LoanStatus } from "@/lib/types"
import { cn } from "@/lib/utils"

interface PendingBadgeProps {
  months: number
  status?: LoanStatus
  className?: string
}

export function PendingBadge({ months, status = "active", className }: PendingBadgeProps) {
  const { t } = useI18n()
  if (status === "closed") {
    return (
      <Badge variant="outline" className={cn("gap-1 text-muted-foreground", className)}>
        <Lock className="size-3" aria-hidden />
        {t("closed")}
      </Badge>
    )
  }
  if (months <= 0) {
    return (
      <Badge className={cn("gap-1 border-transparent bg-success-soft text-success", className)}>
        <CheckCircle2 className="size-3" aria-hidden />
        {t("upToDate")}
      </Badge>
    )
  }
  return (
    <Badge className={cn("gap-1 border-transparent", months >= 3 ? "bg-danger-soft text-danger" : "bg-warning-soft text-warning", className)}>
      <AlertTriangle className="size-3" aria-hidden />
      {months === 1 ? t("monthDue") : t("monthsDue", { n: months })}
    </Badge>
  )
}
