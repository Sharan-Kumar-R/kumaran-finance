import type { LucideIcon } from "lucide-react"

import { Card, CardContent } from "@/components/ui/card"
import { cn } from "@/lib/utils"

interface StatCardProps {
  label: string
  value: string
  hint?: string
  icon: LucideIcon
  tone?: "default" | "success" | "warning" | "danger"
}

const toneStyles = {
  default: "bg-secondary text-secondary-foreground",
  success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning",
  danger: "bg-danger-soft text-danger",
}

export function StatCard({ label, value, hint, icon: Icon, tone = "default" }: StatCardProps) {
  return (
    <Card className="h-full min-w-0 gap-0 py-3 transition-[translate,box-shadow] duration-200 ease-out hover:-translate-y-1 hover:shadow-lg hover:shadow-primary/10 sm:py-4">
      <CardContent className="flex flex-col items-start gap-2 px-3 sm:flex-row sm:gap-3 sm:px-4">
        <div className={cn("flex size-9 shrink-0 items-center justify-center rounded-lg sm:size-10", toneStyles[tone])}>
          <Icon className="size-5" aria-hidden />
        </div>
        <div className="w-full min-w-0">
          <p className="text-xs leading-snug text-muted-foreground sm:text-sm">{label}</p>
          <p className="truncate text-lg font-semibold tabular-nums sm:text-2xl">{value}</p>
          {hint && <p className="mt-0.5 text-xs leading-snug text-muted-foreground">{hint}</p>}
        </div>
      </CardContent>
    </Card>
  )
}
