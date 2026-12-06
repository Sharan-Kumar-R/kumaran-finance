import { CalendarRange } from "lucide-react"

import { ScrollArea } from "@/components/common/ScrollArea"
import { monthText, monthTone } from "@/components/loans/monthState"
import { SectionButton } from "@/components/loans/SectionButton"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useI18n } from "@/i18n/LanguageProvider"
import { fmtDate, money, monthLabel } from "@/lib/format"
import type { MonthRow } from "@/lib/types"
import { cn } from "@/lib/utils"

interface LoanScheduleDialogProps {
  borrowerName: string
  schedule: MonthRow[]
  monthsPending: number
}

export function LoanScheduleDialog({ borrowerName, schedule, monthsPending }: LoanScheduleDialogProps) {
  const { t, lang } = useI18n()
  const rows = [...schedule].reverse()
  const detail = t("scheduleSummary", { n: schedule.length, d: monthsPending })

  return (
    <Dialog>
      <DialogTrigger asChild>
        <SectionButton icon={CalendarRange} title={t("monthByMonth")} detail={detail} />
      </DialogTrigger>
      <DialogContent className="flex max-h-[90dvh] flex-col gap-3 p-0 sm:max-w-lg">
        <DialogHeader className="px-5 pt-5">
          <DialogTitle>{t("monthByMonth")}</DialogTitle>
          <DialogDescription>
            {borrowerName} · {detail}
          </DialogDescription>
        </DialogHeader>
        <ScrollArea className="min-h-0 flex-1 border-t pb-2">
          <Table>
            <TableHeader className="sticky top-0 z-10 bg-popover">
              <TableRow>
                <TableHead className="pl-5">{t("month")}</TableHead>
                <TableHead className="text-right">{t("due")}</TableHead>
                <TableHead className="text-right">{t("paidCol")}</TableHead>
                <TableHead className="pr-5 text-right">{t("status")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r.index}>
                  <TableCell className="pl-5">
                    <div className="font-medium">{monthLabel(r.period_start, lang)}</div>
                    <div className="text-xs text-muted-foreground">{t("dueOn", { d: fmtDate(r.due_date, "d MMM yy", lang) })}</div>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{money(r.interest_due)}</TableCell>
                  <TableCell className="text-right tabular-nums">{money(r.interest_paid)}</TableCell>
                  <TableCell className="pr-5 text-right">
                    <span className={cn("rounded-md px-2 py-0.5 text-xs font-medium whitespace-nowrap", monthTone[r.state])}>{t(monthText[r.state])}</span>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  )
}
