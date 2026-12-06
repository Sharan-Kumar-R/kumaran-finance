import { Filter, HandCoins, Plus, Search } from "lucide-react"
import { useMemo, useState } from "react"
import { useSearchParams } from "react-router-dom"

import { EmptyState } from "@/components/common/EmptyState"
import { ExportButton } from "@/components/common/ExportButton"
import { PageHeader } from "@/components/common/PageHeader"
import { LoanFormDialog } from "@/components/loans/LoanFormDialog"
import { LoansTable } from "@/components/loans/LoansTable"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useLoans } from "@/hooks/queries"
import type { TranslationKey } from "@/i18n/en"
import { useI18n } from "@/i18n/LanguageProvider"
import { downloadPdf, pdfText } from "@/lib/exportPdf"
import type { Loan } from "@/lib/types"
import { PageLoader } from "@/components/common/Loader"

type Filter = "active" | "due" | "clear" | "closed" | "all"

const FILTERS: { value: Filter; label: TranslationKey; match: (l: Loan) => boolean }[] = [
  { value: "active", label: "filterActive", match: (l) => l.status === "active" },
  { value: "due", label: "filterDue", match: (l) => l.status === "active" && l.summary.months_pending > 0 },
  { value: "clear", label: "filterClear", match: (l) => l.status === "active" && l.summary.months_pending === 0 },
  { value: "closed", label: "filterClosed", match: (l) => l.status === "closed" },
  { value: "all", label: "filterAll", match: () => true },
]

export function LoansPage() {
  const { t, lang } = useI18n()
  const { data, isLoading } = useLoans()
  const [params] = useSearchParams()
  const initial = params.get("filter")
  const [filter, setFilter] = useState<Filter>(FILTERS.some((f) => f.value === initial) ? (initial as Filter) : "active")
  const [query, setQuery] = useState("")

  const counts = useMemo(
    () => Object.fromEntries(FILTERS.map((f) => [f.value, (data ?? []).filter(f.match).length])) as Record<Filter, number>,
    [data],
  )

  const rows = useMemo(() => {
    const match = FILTERS.find((f) => f.value === filter)!.match
    const q = query.trim().toLowerCase()
    return (data ?? []).filter(
      (l) =>
        match(l) &&
        (!q || l.borrower_name.toLowerCase().includes(q) || (l.borrower_phone ?? "").includes(q) || (l.collateral ?? "").toLowerCase().includes(q)),
    )
  }, [data, filter, query])

  const exportRows = () => {
    const { tx: tEn, money: pdfMoney, date: pdfDate } = pdfText(lang)
    const sorted = [...rows].sort((x, y) => x.borrower_name.localeCompare(y.borrower_name))
    const sum = (f: (l: Loan) => number) => pdfMoney(sorted.reduce((acc, l) => acc + f(l), 0))
    return downloadPdf({
      lang,
      filename: "loans",
      title: `${tEn("loans")} - ${tEn(FILTERS.find((f) => f.value === filter)!.label)}`,
      subtitle: query ? `${tEn("searchLoans")}: "${query}"` : undefined,
      landscape: true,
      sections: [
        {
          head: [tEn("colName"), tEn("phone"), tEn("collateral"), tEn("colGiven"), tEn("colBalance"), tEn("colRate"), tEn("colGivenOn"), tEn("colMonthly"), tEn("colDueAmount"), tEn("colMonthsDue"), tEn("colLastPaid")],
          numericColumns: [3, 4, 5, 7, 8, 9],
          body: sorted.map((l) => [
            l.borrower_name,
            l.borrower_phone,
            l.collateral,
            pdfMoney(l.principal),
            pdfMoney(l.summary.principal_outstanding),
            `${l.interest_rate}%`,
            pdfDate(l.start_date),
            pdfMoney(l.summary.monthly_interest),
            pdfMoney(l.summary.interest_pending),
            l.summary.months_pending,
            pdfDate(l.summary.last_payment_on),
          ]),
          foot: [
            `${tEn("total")} (${sorted.length})`,
            "",
            "",
            sum((l) => l.principal),
            sum((l) => l.summary.principal_outstanding),
            "",
            "",
            sum((l) => l.summary.monthly_interest),
            sum((l) => l.summary.interest_pending),
            "",
            "",
          ],
        },
      ],
    })
  }

  return (
    <div className="grid grid-cols-1 gap-4">
      <PageHeader
        title={t("loans")}
        description={t("loansHint")}
        actions={
          <LoanFormDialog
            trigger={
              <Button>
                <Plus data-icon="inline-start" />
                {t("newLoan")}
              </Button>
            }
          />
        }
      />

      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input aria-label={t("searchLoans")} placeholder={t("searchLoans")} className="pl-9" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <Select value={filter} onValueChange={(v) => setFilter(v as Filter)}>
          <SelectTrigger aria-label={t("status")} className="w-36 shrink-0 bg-card sm:w-44">
            <Filter className="text-muted-foreground" aria-hidden />
            <SelectValue />
          </SelectTrigger>
          <SelectContent align="end">
            {FILTERS.map((f) => (
              <SelectItem key={f.value} value={f.value}>
                {t(f.label)} ({counts[f.value]})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <ExportButton onExport={exportRows} disabled={rows.length === 0} compact className="sm:hidden" />
        <ExportButton onExport={exportRows} disabled={rows.length === 0} className="hidden sm:inline-flex" />
      </div>

      {isLoading ? (
        <PageLoader />
      ) : rows.length === 0 ? (
        <EmptyState icon={HandCoins} title={t("nothingHere")} />
      ) : (
        <LoansTable loans={rows} />
      )}
    </div>
  )
}
