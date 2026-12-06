import { CalendarDays, ChevronRight, IndianRupee, MessageCircle } from "lucide-react"
import { Link } from "react-router-dom"

import { PendingBadge } from "@/components/common/PendingBadge"
import { BacklogCalendarDialog } from "@/components/loans/BacklogCalendarDialog"
import { PaymentFormDialog } from "@/components/loans/PaymentFormDialog"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { useI18n } from "@/i18n/LanguageProvider"
import { money, shortDate } from "@/lib/format"
import { loanTerms, whatsappLink } from "@/lib/loanText"
import type { Loan } from "@/lib/types"
import { cn } from "@/lib/utils"

interface LoanCardProps {
  loan: Loan
  showBorrower?: boolean
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div className="min-w-0">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={cn("truncate font-semibold tabular-nums", tone)}>{value}</p>
    </div>
  )
}

export function LoanCard({ loan, showBorrower = false }: LoanCardProps) {
  const { t, lang } = useI18n()
  const s = loan.summary
  const title = showBorrower ? loan.borrower_name : t("loanOf", { v: money(loan.principal) })
  const dueLabel = t("monthsDue", { n: s.months_pending })
  const remind =
    loan.borrower_phone && s.interest_pending > 0
      ? whatsappLink(loan.borrower_phone, t("remindMessage", { name: loan.borrower_name, v: money(s.interest_pending), n: dueLabel }))
      : null

  const stats = [
    { label: t("balanceAsal"), value: money(s.principal_outstanding) },
    { label: t("monthlyInterest"), value: money(s.monthly_interest) },
    { label: t("interestReceived"), value: money(s.interest_paid), tone: "text-success" },
    { label: t("interestDue"), value: money(s.interest_pending), tone: s.interest_pending > 0 ? "text-danger" : "" },
  ]

  return (
    <Card className="gap-0 py-0">
      <CardContent className="grid gap-4 p-4">
        <div className="flex items-start justify-between gap-3">
          <Link to={`/loans/${loan.id}`} className="group min-w-0 cursor-pointer">
            <p className="truncate text-lg font-semibold group-hover:text-primary">{title}</p>
            <p className="text-sm text-muted-foreground">
              {showBorrower && `${money(loan.principal)} · `}
              {loanTerms(t, loan)} · {t("since", { d: shortDate(loan.start_date, lang) })}
            </p>
          </Link>
          <PendingBadge months={s.months_pending} status={loan.status} className="shrink-0" />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {stats.map((st) => (
            <Stat key={st.label} {...st} />
          ))}
        </div>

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
          <Button variant="ghost" asChild className="ml-auto">
            <Link to={`/loans/${loan.id}`}>
              {t("details")}
              <ChevronRight data-icon="inline-end" />
            </Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
