import { AlertTriangle, ArrowDownRight, ArrowUpRight, HandCoins, IndianRupee, Scale, TrendingUp, UserPlus, Wallet, WalletCards } from "lucide-react"
import { Link } from "react-router-dom"

import { BorrowerFormDialog } from "@/components/borrowers/BorrowerFormDialog"
import { EmptyState } from "@/components/common/EmptyState"
import { PageHeader } from "@/components/common/PageHeader"
import { StatCard } from "@/components/common/StatCard"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { useDashboard } from "@/hooks/queries"
import { useI18n } from "@/i18n/LanguageProvider"
import { money, shortDate } from "@/lib/format"

export function DashboardPage() {
  const { t, lang } = useI18n()
  const { data, isLoading } = useDashboard()
  const today = new Date().toLocaleDateString(lang === "ta" ? "ta-IN" : "en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" })

  return (
    <div className="grid grid-cols-1 gap-6">
      <PageHeader
        title={t("overview")}
        description={today}
      />

      {isLoading || !data ? (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard label={t("moneyOutside")} value={money(data.principal_outstanding)} hint={t("activeLoans", { n: data.active_loans })} icon={Wallet} />
            <StatCard label={t("interestPerMonth")} value={money(data.expected_monthly_interest)} hint={t("interestPerMonthHint")} icon={TrendingUp} />
            <StatCard
              label={t("receivedThisMonth")}
              value={money(data.collected_this_month)}
              hint={t("totalEarned", { v: money(data.interest_collected) })}
              icon={IndianRupee}
              tone="success"
            />
            <Link to="/loans?filter=due" className="cursor-pointer rounded-xl transition-opacity hover:opacity-90">
            <StatCard
              label={t("pendingToCollect")}
              value={money(data.interest_pending)}
              hint={t("peopleBehind", { n: data.overdue.length })}
              icon={AlertTriangle}
              tone={data.interest_pending > 0 ? "danger" : "success"}
            />
            </Link>
          </div>

          {data.borrower_count === 0 && (
            <EmptyState
              icon={HandCoins}
              title={t("noOneYet")}
              description={t("noOneYetHint")}
              action={
                <BorrowerFormDialog
                  trigger={
                    <Button>
                      <UserPlus data-icon="inline-start" />
                      {t("addFirstPerson")}
                    </Button>
                  }
                />
              }
            />
          )}

          <section className="grid gap-3">
            <h2 className="text-lg font-semibold">{t("familySection")}</h2>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <StatCard label={t("ourDebtOutstanding")} value={money(data.debt_outstanding)} icon={WalletCards} />
              <StatCard label={t("monthlyEmi")} value={money(data.monthly_emi)} icon={ArrowUpRight} tone="warning" />
              <StatCard
                label={t("netMonthly")}
                value={money(data.net_monthly)}
                hint={t("netMonthlyHint")}
                icon={ArrowDownRight}
                tone={data.net_monthly >= 0 ? "success" : "danger"}
              />
              <StatCard
                label={t("netPosition")}
                value={money(data.net_worth_position)}
                hint={t("netPositionHint")}
                icon={Scale}
                tone={data.net_worth_position >= 0 ? "success" : "danger"}
              />
            </div>
            {data.next_emis.length > 0 && (
              <Card className="gap-2 py-4">
                <CardContent className="px-4">
                  <p className="mb-2 text-sm font-medium">{t("upcomingEmis")}</p>
                  <ul className="divide-y text-sm">
                    {data.next_emis.map((d) => (
                      <li key={d.id}>
                        <Link to={`/debts/${d.id}`} className="flex items-center justify-between gap-2 py-2 hover:text-primary">
                          <span className="min-w-0 truncate">
                            <span className="font-medium">{d.lender}</span> · {t(`kind_${d.kind}`)}
                          </span>
                          <span className="shrink-0 tabular-nums">
                            {money(d.summary.emi)} · {shortDate(d.summary.next_emi_date, lang)}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )}
          </section>
        </>
      )}
    </div>
  )
}
