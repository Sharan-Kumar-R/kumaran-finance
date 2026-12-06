import { ArrowLeft, CalendarDays, IndianRupee, Lock, MessageCircle, Pencil, Trash2, Unlock, Wallet } from "lucide-react"
import { Link, useNavigate, useParams } from "react-router-dom"

import { ConfirmDialog } from "@/components/common/ConfirmDialog"
import { EmptyState } from "@/components/common/EmptyState"
import { ExportButton } from "@/components/common/ExportButton"
import { PendingBadge } from "@/components/common/PendingBadge"
import { BacklogCalendarDialog } from "@/components/loans/BacklogCalendarDialog"
import { LoanFormDialog } from "@/components/loans/LoanFormDialog"
import { PaymentFormDialog } from "@/components/loans/PaymentFormDialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useFinanceMutation, useLoan } from "@/hooks/queries"
import type { TranslationKey } from "@/i18n/en"
import { useI18n } from "@/i18n/LanguageProvider"
import { api } from "@/lib/api"
import { fmtDate, money, monthLabel, shortDate } from "@/lib/format"
import { downloadPdf, pdfDate, pdfMoney, tEn } from "@/lib/exportPdf"
import { loanTerms, whatsappLink } from "@/lib/loanText"
import type { MonthState } from "@/lib/types"
import { cn } from "@/lib/utils"
import { PageLoader } from "@/components/common/Loader"
import { ScrollArea } from "@/components/common/ScrollArea"
import { Spinner } from "@/components/ui/spinner"

const monthTone: Record<MonthState, string> = {
  paid: "bg-success-soft text-success",
  partial: "bg-warning-soft text-warning",
  pending: "bg-danger-soft text-danger",
  upcoming: "bg-muted text-muted-foreground",
}

const monthText: Record<MonthState, TranslationKey> = {
  paid: "paid",
  partial: "partPaid",
  pending: "notPaid",
  upcoming: "running",
}

export function LoanDetailPage() {
  const { t, lang } = useI18n()
  const id = Number(useParams().id)
  const navigate = useNavigate()
  const { data: loan, isLoading, isError } = useLoan(id)
  const removeLoan = useFinanceMutation(() => api.deleteLoan(id), t("loanDeleted"))
  const toggle = useFinanceMutation(
    () => api.updateLoan(id, { status: loan?.status === "active" ? "closed" : "active" }),
    loan?.status === "active" ? t("loanClosed") : t("loanReopened"),
  )
  const removePayment = useFinanceMutation((paymentId: number) => api.deletePayment(paymentId), t("paymentRemoved"))

  if (isError) return <EmptyState icon={Wallet} title={t("loanNotFound")} action={<Button asChild><Link to="/loans">{t("backToLoans")}</Link></Button>} />
  if (isLoading || !loan) return <PageLoader />

  const s = loan.summary
  const stats = [
    { label: t("amountGivenLabel"), value: money(loan.principal) },
    { label: t("balanceAsal"), value: money(s.principal_outstanding) },
    { label: t("monthlyInterest"), value: money(s.monthly_interest) },
    { label: t("monthsCounted"), value: String(s.months_elapsed) },
    { label: t("interestReceived"), value: money(s.interest_paid), tone: "text-success" },
    { label: t("interestDue"), value: money(s.interest_pending), tone: s.interest_pending > 0 ? "text-danger" : "" },
    { label: t("lastPayment"), value: shortDate(s.last_payment_on, lang) },
    { label: t("nextDue"), value: shortDate(s.next_due_date, lang) },
    ...(s.pronote_expiry
      ? [{ label: t("pronoteExpiry"), value: shortDate(s.pronote_expiry, lang), tone: (s.pronote_days_left ?? 999) <= 90 ? "text-warning" : "" }]
      : []),
  ]
  const dueLabel = t("monthsDue", { n: s.months_pending })
  const remind =
    loan.borrower_phone && s.interest_pending > 0
      ? whatsappLink(loan.borrower_phone, t("remindMessage", { name: loan.borrower_name, v: money(s.interest_pending), n: dueLabel }))
      : null
  const scheduleRows = [...loan.schedule].reverse()

  const exportStatement = () =>
    downloadPdf({
      filename: `statement-${loan.borrower_name.replace(/\W+/g, "-")}`,
      title: `${loan.borrower_name} - ${tEn("loanOf", { v: pdfMoney(loan.principal) })}`,
      subtitle: [loan.borrower_phone, loan.collateral && tEn("security", { v: loan.collateral })].filter(Boolean).join("  |  ") || undefined,
      sections: [
        {
          summary: [
            [tEn("amountGivenLabel"), pdfMoney(loan.principal)],
            [tEn("colRate"), tEn("perMonthRate", { r: loan.interest_rate })],
            [tEn("dateGiven"), pdfDate(loan.start_date)],
            [tEn("balanceAsal"), pdfMoney(s.principal_outstanding)],
            [tEn("monthlyInterest"), pdfMoney(s.monthly_interest)],
            [tEn("interestReceived"), pdfMoney(s.interest_paid)],
            [tEn("interestDue"), `${pdfMoney(s.interest_pending)} (${tEn("monthsDue", { n: s.months_pending })})`],
            [tEn("lastPayment"), pdfDate(s.last_payment_on)],
          ],
        },
        {
          title: tEn("monthByMonth"),
          head: [tEn("month"), tEn("dueDate"), tEn("balanceAsal"), tEn("interestCol"), tEn("paidCol"), tEn("status")],
          numericColumns: [2, 3, 4],
          body: loan.schedule.map((r) => [monthLabel(r.period_start), pdfDate(r.due_date), pdfMoney(r.principal_base), pdfMoney(r.interest_due), pdfMoney(r.interest_paid), tEn(monthText[r.state])]),
        },
        {
          title: tEn("paymentsReceived"),
          head: [tEn("dateReceived"), tEn("amount"), tEn("paymentType"), tEn("notes")],
          numericColumns: [1],
          body: [...loan.payments].reverse().map((p) => [pdfDate(p.paid_on), pdfMoney(p.amount), p.kind === "interest" ? tEn("interestTab") : tEn("principalTab"), p.note]),
        },
      ],
    })

  return (
    <div className="grid grid-cols-1 gap-5">
      <Button variant="ghost" asChild className="-ml-3 w-fit">
        <Link to={`/people/${loan.borrower_id}`}>
          <ArrowLeft data-icon="inline-start" />
          {loan.borrower_name}
        </Link>
      </Button>

      <Card className="py-4">
        <CardContent className="grid gap-4 px-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h1 className="text-2xl font-semibold tracking-tight">
                {money(loan.principal)} · {loan.borrower_name}
              </h1>
              <p className="text-sm text-muted-foreground">
                {loanTerms(t, loan)} · {t("givenOn", { d: shortDate(loan.start_date, lang) })}
                {loan.collateral && ` · ${t("security", { v: loan.collateral })}`}
              </p>
              {loan.notes && <p className="mt-1 text-sm">{loan.notes}</p>}
            </div>
            <PendingBadge months={s.months_pending} status={loan.status} />
          </div>

          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-lg bg-muted p-3 sm:grid-cols-4">
            {stats.map((st) => (
              <div key={st.label}>
                <dt className="text-xs text-muted-foreground">{st.label}</dt>
                <dd className={cn("font-semibold tabular-nums", st.tone)}>{st.value}</dd>
              </div>
            ))}
          </dl>
          {s.advance_credit > 0 && (
            <p className="rounded-lg bg-success-soft px-3 py-2 text-sm text-success">{t("advanceCredit", { v: money(s.advance_credit) })}</p>
          )}

          <div className="flex flex-wrap gap-2">
            {loan.status === "active" && (
              <PaymentFormDialog
                loan={loan}
                trigger={
                  <Button className="flex-1 sm:flex-none">
                    <IndianRupee data-icon="inline-start" />
                    {t("recordPayment")}
                  </Button>
                }
              />
            )}
            <BacklogCalendarDialog
              loanId={loan.id}
              title={`${loan.borrower_name} · ${money(loan.principal)}`}
              trigger={
                <Button variant="outline" className="flex-1 sm:flex-none">
                  <CalendarDays data-icon="inline-start" />
                  {t("calendar")}
                </Button>
              }
            />
            {remind && (
              <Button variant="outline" asChild className="text-success">
                <a href={remind} target="_blank" rel="noreferrer">
                  <MessageCircle data-icon="inline-start" />
                  {t("remind")}
                </a>
              </Button>
            )}
            <div className="flex gap-2 sm:ml-auto">
              <ExportButton onExport={exportStatement} compact />
              <LoanFormDialog
                loan={loan}
                trigger={
                  <Button variant="outline" size="icon" aria-label={t("editLoan")}>
                    <Pencil />
                  </Button>
                }
              />
              <Button
                variant="outline"
                size="icon"
                aria-label={loan.status === "active" ? t("closeLoan") : t("reopenLoan")}
                title={loan.status === "active" ? t("closeLoan") : t("reopenLoan")}
                onClick={() => toggle.mutate(undefined)}
                disabled={toggle.isPending}
              >
                {toggle.isPending ? <Spinner aria-hidden role="presentation" /> : loan.status === "active" ? <Lock /> : <Unlock />}
              </Button>
              <ConfirmDialog
                title={t("deleteLoanTitle")}
                description={t("deleteLoanBody")}
                onConfirm={() => removeLoan.mutate(undefined, { onSuccess: () => navigate(`/people/${loan.borrower_id}`) })}
                trigger={
                  <Button variant="outline" size="icon" aria-label={t("deleteLoanTitle")} className="text-danger">
                    <Trash2 />
                  </Button>
                }
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="gap-2 py-4">
          <CardHeader className="px-4">
            <CardTitle>{t("paymentsReceived")}</CardTitle>
          </CardHeader>
          <CardContent className="px-0">
            {loan.payments.length === 0 ? (
              <p className="px-4 py-6 text-center text-sm text-muted-foreground">{t("noPayments")}</p>
            ) : (
              <ul className="divide-y">
                {loan.payments.map((p) => (
                  <li key={p.id} className="flex items-center gap-3 px-4 py-2.5">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold tabular-nums">{money(p.amount)}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {shortDate(p.paid_on, lang)}
                        {p.note && ` · ${p.note}`}
                      </p>
                    </div>
                    <Badge variant={p.kind === "interest" ? "secondary" : "outline"}>{p.kind === "interest" ? t("interestTab") : t("principalTab")}</Badge>
                    <ConfirmDialog
                      title={t("removePaymentTitle")}
                      description={t("removePaymentBody", { v: money(p.amount), d: shortDate(p.paid_on, lang) })}
                      confirmLabel={t("remove")}
                      onConfirm={() => removePayment.mutate(p.id)}
                      trigger={
                        <Button variant="ghost" size="icon" aria-label={t("removePaymentTitle")} className="text-muted-foreground hover:text-danger">
                          <Trash2 />
                        </Button>
                      }
                    />
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card className="gap-2 py-4">
          <CardHeader className="px-4">
            <CardTitle>{t("monthByMonth")}</CardTitle>
          </CardHeader>
          <CardContent className="px-0">
            <ScrollArea className="max-h-[28rem]">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-4">{t("month")}</TableHead>
                  <TableHead className="text-right">{t("due")}</TableHead>
                  <TableHead className="text-right">{t("paidCol")}</TableHead>
                  <TableHead className="pr-4 text-right">{t("status")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {scheduleRows.map((r) => (
                  <TableRow key={r.index}>
                    <TableCell className="pl-4">
                      <div className="font-medium">{monthLabel(r.period_start, lang)}</div>
                      <div className="text-xs text-muted-foreground">{t("dueOn", { d: fmtDate(r.due_date, "d MMM yy", lang) })}</div>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{money(r.interest_due)}</TableCell>
                    <TableCell className="text-right tabular-nums">{money(r.interest_paid)}</TableCell>
                    <TableCell className="pr-4 text-right">
                      <span className={cn("rounded-md px-2 py-0.5 text-xs font-medium whitespace-nowrap", monthTone[r.state])}>{t(monthText[r.state])}</span>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </ScrollArea>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
