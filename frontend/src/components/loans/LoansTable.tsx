import { ArrowDown, ArrowUp, ArrowUpDown, CalendarDays, IndianRupee, MessageCircle } from "lucide-react"
import { useMemo, useState, type ReactNode } from "react"
import { useNavigate } from "react-router-dom"

import { PendingBadge } from "@/components/common/PendingBadge"
import { BacklogCalendarDialog } from "@/components/loans/BacklogCalendarDialog"
import { PaymentFormDialog } from "@/components/loans/PaymentFormDialog"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import type { TranslationKey } from "@/i18n/en"
import { useI18n } from "@/i18n/LanguageProvider"
import { fmtDate, money } from "@/lib/format"
import { whatsappLink } from "@/lib/loanText"
import type { Loan } from "@/lib/types"
import { cn } from "@/lib/utils"

type SortKey = "name" | "given" | "balance" | "rate" | "start" | "monthly" | "monthsDue" | "dueAmount" | "lastPaid"

const SORTERS: Record<SortKey, (l: Loan) => string | number> = {
  name: (l) => l.borrower_name.toLowerCase(),
  given: (l) => l.principal,
  balance: (l) => l.summary.principal_outstanding,
  rate: (l) => l.interest_rate,
  start: (l) => l.start_date,
  monthly: (l) => l.summary.monthly_interest,
  monthsDue: (l) => l.summary.months_pending,
  dueAmount: (l) => l.summary.interest_pending,
  lastPaid: (l) => l.summary.last_payment_on ?? "",
}

interface Column {
  key: SortKey
  label: TranslationKey
  align?: "right"
  className?: string
}

const COLUMNS: Column[] = [
  { key: "given", label: "colGiven", align: "right", className: "hidden sm:table-cell" },
  { key: "balance", label: "colBalance", align: "right", className: "hidden sm:table-cell" },
  { key: "rate", label: "colRate", align: "right", className: "hidden sm:table-cell" },
  { key: "start", label: "colGivenOn", className: "hidden md:table-cell" },
  { key: "monthly", label: "colMonthly", align: "right", className: "hidden sm:table-cell" },
  { key: "dueAmount", label: "colDueAmount", align: "right" },
  { key: "monthsDue", label: "colMonthsDue" },
  { key: "lastPaid", label: "colLastPaid", className: "hidden md:table-cell" },
]

interface LoansTableProps {
  loans: Loan[]
  defaultSort?: { key: SortKey; desc: boolean }
  showTotals?: boolean
}

export function LoansTable({ loans, defaultSort = { key: "name", desc: false }, showTotals = true }: LoansTableProps) {
  const { t } = useI18n()
  const navigate = useNavigate()
  const [sort, setSort] = useState(defaultSort)

  const rows = useMemo(() => {
    const get = SORTERS[sort.key]
    return [...loans].sort((a, b) => {
      const x = get(a)
      const y = get(b)
      const cmp = typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y))
      return sort.desc ? -cmp : cmp
    })
  }, [loans, sort])

  const totals = useMemo(
    () => ({
      given: loans.reduce((s, l) => s + l.principal, 0),
      balance: loans.reduce((s, l) => s + l.summary.principal_outstanding, 0),
      monthly: loans.reduce((s, l) => s + l.summary.monthly_interest, 0),
      due: loans.reduce((s, l) => s + l.summary.interest_pending, 0),
    }),
    [loans],
  )

  const toggle = (key: SortKey) =>
    setSort((s) => (s.key === key ? { key, desc: !s.desc } : { key, desc: key !== "name" }))

  const header = (key: SortKey, label: ReactNode, align?: "right") => {
    const active = sort.key === key
    const Icon = !active ? ArrowUpDown : sort.desc ? ArrowDown : ArrowUp
    return (
      <button
        type="button"
        onClick={() => toggle(key)}
        className={cn(
          "inline-flex h-8 cursor-pointer items-center gap-1 rounded-md px-1 font-medium whitespace-nowrap hover:text-foreground",
          align === "right" && "flex-row-reverse",
          active ? "text-foreground" : "text-muted-foreground",
        )}
      >
        {label}
        <Icon className="size-3.5 shrink-0" aria-hidden />
      </button>
    )
  }

  return (
    <Card className="gap-0 overflow-hidden py-0">
      <Table>
        <TableHeader className="bg-muted">
          <TableRow>
            <TableHead className="sticky left-0 z-10 bg-muted pl-3">{header("name", t("colName"))}</TableHead>
            {COLUMNS.map((c) => (
              <TableHead key={c.key} className={cn(c.align === "right" && "text-right", c.className)}>
                {header(c.key, t(c.label), c.align)}
              </TableHead>
            ))}
            <TableHead className="pr-3 text-right text-muted-foreground">{t("colActions")}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((loan) => {
            const s = loan.summary
            const remind =
              loan.borrower_phone && s.interest_pending > 0
                ? whatsappLink(loan.borrower_phone, t("remindMessage", { name: loan.borrower_name, v: money(s.interest_pending), n: t("monthsDue", { n: s.months_pending }) }))
                : null
            return (
              <TableRow key={loan.id} className="group cursor-pointer" onClick={() => navigate(`/loans/${loan.id}`)}>
                <TableCell className="sticky left-0 z-10 max-w-36 bg-card pl-3 group-hover:bg-muted sm:max-w-56">
                  <div className="truncate font-medium">{loan.borrower_name}</div>
                  <div className="truncate text-xs text-muted-foreground sm:hidden">
                    {money(s.principal_outstanding)} · {loan.interest_rate}%
                  </div>
                  {loan.collateral && <div className="hidden truncate text-xs text-muted-foreground sm:block">{loan.collateral}</div>}
                </TableCell>
                <TableCell className="hidden text-right tabular-nums sm:table-cell">{money(loan.principal)}</TableCell>
                <TableCell
                  className={cn(
                    "hidden text-right font-medium tabular-nums sm:table-cell",
                    s.principal_outstanding < loan.principal && "text-primary",
                  )}
                >
                  {money(s.principal_outstanding)}
                </TableCell>
                <TableCell className="hidden text-right tabular-nums sm:table-cell">{loan.interest_rate}%</TableCell>
                <TableCell className="hidden whitespace-nowrap md:table-cell">{fmtDate(loan.start_date, "dd/MM/yy")}</TableCell>
                <TableCell className="hidden text-right tabular-nums sm:table-cell">{money(s.monthly_interest)}</TableCell>
                <TableCell className={cn("text-right font-semibold tabular-nums", s.interest_pending > 0 && "text-danger")}>{money(s.interest_pending)}</TableCell>
                <TableCell>
                  <PendingBadge months={s.months_pending} status={loan.status} />
                </TableCell>
                <TableCell className="hidden whitespace-nowrap text-muted-foreground md:table-cell">{fmtDate(s.last_payment_on, "dd/MM/yy")}</TableCell>
                <TableCell className="pr-3" onClick={(e) => e.stopPropagation()}>
                  <div className="flex justify-end gap-1">
                    {remind && (
                      <Button variant="outline" size="icon-sm" asChild className="size-9 text-success">
                        <a href={remind} target="_blank" rel="noreferrer" aria-label={t("remind")} title={t("remind")}>
                          <MessageCircle />
                        </a>
                      </Button>
                    )}
                    {loan.status === "active" && (
                      <PaymentFormDialog
                        loan={loan}
                        trigger={
                          <Button size="icon-sm" aria-label={t("recordPayment")} title={t("recordPayment")} className="size-9">
                            <IndianRupee />
                          </Button>
                        }
                      />
                    )}
                    <BacklogCalendarDialog
                      loanId={loan.id}
                      title={`${loan.borrower_name} · ${money(loan.principal)}`}
                      trigger={
                        <Button variant="outline" size="icon-sm" aria-label={t("calendar")} title={t("calendar")} className="size-9">
                          <CalendarDays />
                        </Button>
                      }
                    />
                  </div>
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
        {showTotals && rows.length > 1 && (
          <TableFooter>
            <TableRow className="font-semibold">
              <TableCell className="sticky left-0 z-10 bg-muted pl-3">
                {t("total")}
                <div className="text-xs font-normal text-muted-foreground">{t("showingCount", { n: rows.length })}</div>
              </TableCell>
              <TableCell className="hidden text-right tabular-nums sm:table-cell">{money(totals.given)}</TableCell>
              <TableCell className="hidden text-right tabular-nums sm:table-cell">{money(totals.balance)}</TableCell>
              <TableCell className="hidden sm:table-cell" />
              <TableCell className="hidden md:table-cell" />
              <TableCell className="hidden text-right tabular-nums sm:table-cell">{money(totals.monthly)}</TableCell>
              <TableCell className={cn("text-right tabular-nums", totals.due > 0 && "text-danger")}>{money(totals.due)}</TableCell>
              <TableCell />
              <TableCell className="hidden md:table-cell" />
              <TableCell />
            </TableRow>
          </TableFooter>
        )}
      </Table>
    </Card>
  )
}
