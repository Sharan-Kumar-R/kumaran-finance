import { ChevronRight, Phone, Search, UserPlus, Users } from "lucide-react"
import { useMemo, useState } from "react"
import { Link, useNavigate } from "react-router-dom"

import { BorrowerFormDialog } from "@/components/borrowers/BorrowerFormDialog"
import { EmptyState } from "@/components/common/EmptyState"
import { PageHeader } from "@/components/common/PageHeader"
import { PendingBadge } from "@/components/common/PendingBadge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useBorrowers } from "@/hooks/queries"
import { useI18n } from "@/i18n/LanguageProvider"
import { money } from "@/lib/format"

export function BorrowersPage() {
  const { t } = useI18n()
  const { data, isLoading } = useBorrowers()
  const [query, setQuery] = useState("")
  const navigate = useNavigate()

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase()
    return (data ?? []).filter((b) => !q || b.name.toLowerCase().includes(q) || (b.phone ?? "").includes(q))
  }, [data, query])

  const addButton = (
    <BorrowerFormDialog
      onSaved={(b) => navigate(`/people/${b.id}`)}
      trigger={
        <Button>
          <UserPlus data-icon="inline-start" />
          {t("addPerson")}
        </Button>
      }
    />
  )

  return (
    <div className="grid grid-cols-1 gap-5">
      <PageHeader title={t("people")} description={t("peopleCount", { n: data?.length ?? 0 })} actions={addButton} />

      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <Input
          aria-label={t("searchPeople")}
          placeholder={t("searchPeople")}
          className="pl-9"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      {isLoading ? (
        <div className="grid gap-2">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-20" />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <EmptyState icon={Users} title={query ? t("noMatch") : t("noPeople")} action={!query && addButton} />
      ) : (
        <>
          <div className="grid gap-2 md:hidden">
            {rows.map((b) => (
              <Link key={b.id} to={`/people/${b.id}`} className="cursor-pointer">
                <Card className="gap-2 px-4 py-3 transition-colors hover:bg-muted/50">
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{b.name}</p>
                      {b.phone && (
                        <p className="flex items-center gap-1 text-sm text-muted-foreground">
                          <Phone className="size-3" aria-hidden />
                          {b.phone}
                        </p>
                      )}
                    </div>
                    <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
                  </div>
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span className="tabular-nums">
                      <span className="text-muted-foreground">{t("balance")} </span>
                      <span className="font-semibold">{money(b.principal_outstanding)}</span>
                    </span>
                    {b.loan_count > 0 && <PendingBadge months={b.months_pending} status={b.active_loans ? "active" : "closed"} />}
                  </div>
                </Card>
              </Link>
            ))}
          </div>

          <Card className="hidden py-0 md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-4">{t("name")}</TableHead>
                  <TableHead>{t("phone")}</TableHead>
                  <TableHead className="text-right">{t("totalGiven")}</TableHead>
                  <TableHead className="text-right">{t("balance")}</TableHead>
                  <TableHead className="text-right">{t("dueCol")}</TableHead>
                  <TableHead className="pr-4">{t("status")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((b) => (
                  <TableRow key={b.id} className="cursor-pointer" onClick={() => navigate(`/people/${b.id}`)}>
                    <TableCell className="pl-4 font-medium">
                      <Link to={`/people/${b.id}`} className="hover:text-primary">
                        {b.name}
                      </Link>
                      {b.loan_count > 1 && <div className="text-xs font-normal text-muted-foreground">{t("loanCount", { n: b.loan_count })}</div>}
                    </TableCell>
                    <TableCell className="text-muted-foreground">{b.phone ?? "—"}</TableCell>
                    <TableCell className="text-right tabular-nums">{money(b.total_given)}</TableCell>
                    <TableCell className="text-right font-medium tabular-nums">{money(b.principal_outstanding)}</TableCell>
                    <TableCell className={`text-right tabular-nums ${b.interest_pending > 0 ? "text-danger" : ""}`}>
                      {money(b.interest_pending)}
                    </TableCell>
                    <TableCell className="pr-4">
                      {b.loan_count > 0 ? <PendingBadge months={b.months_pending} status={b.active_loans ? "active" : "closed"} /> : <span className="text-sm text-muted-foreground">{t("noLoans")}</span>}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </>
      )}
    </div>
  )
}
