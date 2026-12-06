import { ArrowLeft, CalendarDays, IndianRupee, Lock, MessageCircle, Pencil, Trash2, Unlock, Wallet } from "lucide-react"
import { Link, useNavigate, useParams } from "react-router-dom"

import { ConfirmDialog } from "@/components/common/ConfirmDialog"
import { EmptyState } from "@/components/common/EmptyState"
import { ExportButton } from "@/components/common/ExportButton"
import { PendingBadge } from "@/components/common/PendingBadge"
import { BacklogCalendarDialog } from "@/components/loans/BacklogCalendarDialog"
import { LoanFormDialog } from "@/components/loans/LoanFormDialog"
import { LoanPaymentsDialog } from "@/components/loans/LoanPaymentsDialog"
import { LoanScheduleDialog } from "@/components/loans/LoanScheduleDialog"
import { monthText } from "@/components/loans/monthState"
import { PaymentFormDialog } from "@/components/loans/PaymentFormDialog"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { useFinanceMutation, useLoan } from "@/hooks/queries"
import { useI18n } from "@/i18n/LanguageProvider"
import { api } from "@/lib/api"
import { money, monthLabel, shortDate } from "@/lib/format"
import { downloadPdf, pdfText } from "@/lib/exportPdf"
import { loanTerms, whatsappLink } from "@/lib/loanText"
import { cn } from "@/lib/utils"
import { PageLoader } from "@/components/common/Loader"
import { Spinner } from "@/components/ui/spinner"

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

  const exportStatement = () => {
    const { tx: tEn, money: pdfMoney, date: pdfDate } = pdfText(lang)
    return downloadPdf({
      lang,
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
          body: loan.schedule.map((r) => [monthLabel(r.period_start, lang), pdfDate(r.due_date), pdfMoney(r.principal_base), pdfMoney(r.interest_due), pdfMoney(r.interest_paid), tEn(monthText[r.state])]),
        },
        {
          title: tEn("paymentsReceived"),
          head: [tEn("dateReceived"), tEn("amount"), tEn("paymentType"), tEn("notes")],
          numericColumns: [1],
          body: [...loan.payments].reverse().map((p) => [pdfDate(p.paid_on), pdfMoney(p.amount), p.kind === "interest" ? tEn("interestTab") : tEn("principalTab"), p.note]),
        },
      ],
    })
  }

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

      <div className="grid gap-3 sm:grid-cols-2">
        <LoanPaymentsDialog borrowerName={loan.borrower_name} payments={loan.payments} />
        <LoanScheduleDialog borrowerName={loan.borrower_name} schedule={loan.schedule} monthsPending={s.months_pending} />
      </div>
    </div>
  )
}
