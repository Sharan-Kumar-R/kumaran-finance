import { getYear } from "date-fns"
import { CalendarDays, Check, ChevronLeft, ChevronRight, Clock, X } from "lucide-react"
import { useMemo, useState, type ReactNode } from "react"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { useLoan } from "@/hooks/queries"
import type { TranslationKey } from "@/i18n/en"
import { useI18n } from "@/i18n/LanguageProvider"
import { bucketByMonth } from "@/lib/calendar"
import { fmtDate, money, monthShort, todayIso } from "@/lib/format"
import type { MonthState } from "@/lib/types"
import { cn } from "@/lib/utils"
import { PageLoader } from "@/components/common/Loader"

interface BacklogCalendarDialogProps {
  loanId: number
  title: string
  trigger: ReactNode
}

const stateStyle: Record<MonthState, { cell: string; label: TranslationKey; icon: typeof Check }> = {
  paid: { cell: "border-success/30 bg-success-soft text-success", label: "paid", icon: Check },
  partial: { cell: "border-warning/40 bg-warning-soft text-warning", label: "partPaid", icon: Clock },
  pending: { cell: "border-danger/40 bg-danger-soft text-danger", label: "notPaid", icon: X },
  upcoming: { cell: "border-border bg-card text-muted-foreground", label: "running", icon: Clock },
}

const MONTHS = Array.from({ length: 12 }, (_, i) => i)
const pad = (n: number) => String(n).padStart(2, "0")

export function BacklogCalendarDialog({ loanId, title, trigger }: BacklogCalendarDialogProps) {
  const { t, lang } = useI18n()
  const [open, setOpen] = useState(false)
  const [year, setYear] = useState<number | null>(null)
  const loan = useLoan(open ? loanId : null)
  const today = todayIso()

  const buckets = useMemo(() => bucketByMonth(loan.data?.schedule ?? [], today), [loan.data, today])
  const keys = [...buckets.keys()].sort()
  const firstYear = keys.length ? Number(keys[0].slice(0, 4)) : getYear(new Date())
  const lastYear = keys.length ? Number(keys[keys.length - 1].slice(0, 4)) : getYear(new Date())
  const currentYear = Math.min(Math.max(getYear(new Date()), firstYear), lastYear)
  const shownYear = year ?? currentYear

  const pending = keys.map((k) => buckets.get(k)!).filter((b) => (b.state === "pending" || b.state === "partial") && b.lastDue <= today)
  const pendingAmount = loan.data?.summary.interest_pending ?? 0

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (next) setYear(null)
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[92dvh] scroll-area overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CalendarDays className="size-5 text-primary" aria-hidden />
            {t("calendarTitle")}
          </DialogTitle>
          <DialogDescription>{title}</DialogDescription>
        </DialogHeader>

        {loan.isLoading || !loan.data ? (
          <PageLoader />
        ) : (
          <div className="grid gap-4">
            <div className={cn("rounded-lg px-3 py-2 text-sm font-medium", pendingAmount > 0 ? "bg-danger-soft text-danger" : "bg-success-soft text-success")}>
              {pendingAmount > 0 ? t("pendingSummary", { n: loan.data.summary.months_pending, v: money(pendingAmount) }) : t("allPaid")}
            </div>

            <div className="flex items-center justify-between">
              <Button variant="outline" size="icon" aria-label={t("previousYear")} disabled={shownYear <= firstYear} onClick={() => setYear(shownYear - 1)}>
                <ChevronLeft />
              </Button>
              <span className="text-lg font-semibold tabular-nums">{shownYear}</span>
              <Button variant="outline" size="icon" aria-label={t("nextYear")} disabled={shownYear >= lastYear} onClick={() => setYear(shownYear + 1)}>
                <ChevronRight />
              </Button>
            </div>

            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {MONTHS.map((m) => {
                const date = new Date(shownYear, m, 1)
                const bucket = buckets.get(`${shownYear}-${pad(m + 1)}`)
                if (!bucket) {
                  return (
                    <div key={m} className="flex h-20 flex-col justify-between rounded-lg border border-dashed p-2 text-muted-foreground/60">
                      <span className="text-sm font-medium">{monthShort(date, lang)}</span>
                      <span className="text-xs">—</span>
                    </div>
                  )
                }
                const style = stateStyle[bucket.state]
                const Icon = style.icon
                return (
                  <div key={m} className={cn("flex h-20 flex-col justify-between rounded-lg border p-2", style.cell)}>
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold">{monthShort(date, lang)}</span>
                      <Icon className="size-4" aria-hidden />
                    </div>
                    <div className="text-xs leading-tight">
                      <div className="font-medium">{t(style.label)}</div>
                      <div className="tabular-nums opacity-90">
                        {bucket.state === "partial" ? `${money(bucket.paid)}/${money(bucket.due)}` : money(bucket.due)}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>

            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
              {(Object.keys(stateStyle) as MonthState[]).map((s) => (
                <span key={s} className="flex items-center gap-1.5">
                  <span className={cn("size-3 rounded-sm border", stateStyle[s].cell)} />
                  {t(stateStyle[s].label)}
                </span>
              ))}
            </div>

            {pending.length > 0 && (
              <div className="grid gap-1">
                <p className="text-sm font-medium">{t("pendingList")}</p>
                <ul className="divide-y rounded-lg border text-sm">
                  {pending.map((b) => (
                    <li key={b.key} className="flex items-center justify-between gap-2 px-3 py-2">
                      <span>
                        {fmtDate(`${b.key}-01`, "MMM yyyy", lang)}
                        <span className="ml-2 text-xs text-muted-foreground">{t("dueOn", { d: fmtDate(b.lastDue, "d MMM", lang) })}</span>
                      </span>
                      <span className="font-medium tabular-nums text-danger">{money(b.due - b.paid)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
