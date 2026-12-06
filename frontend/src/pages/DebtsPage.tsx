import { ArrowUpRight, Percent, Plus, WalletCards } from "lucide-react"

import { EmptyState } from "@/components/common/EmptyState"
import { PageHeader } from "@/components/common/PageHeader"
import { StatCard } from "@/components/common/StatCard"
import { DebtCard } from "@/components/debts/DebtCard"
import { DebtFormDialog } from "@/components/debts/DebtFormDialog"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useDebts } from "@/hooks/queries"
import { useI18n } from "@/i18n/LanguageProvider"
import { money } from "@/lib/format"

export function DebtsPage() {
  const { t } = useI18n()
  const { data, isLoading } = useDebts()
  const debts = data ?? []
  const active = debts.filter((d) => d.status === "active" && d.summary.outstanding > 0)
  const outstanding = active.reduce((s, d) => s + d.summary.outstanding, 0)
  const emi = active.filter((d) => !d.summary.in_moratorium).reduce((s, d) => s + d.summary.emi, 0)
  const interest = active.reduce((s, d) => s + d.summary.total_interest, 0)

  const add = (
    <DebtFormDialog
      trigger={
        <Button>
          <Plus data-icon="inline-start" />
          {t("addDebt")}
        </Button>
      }
    />
  )

  return (
    <div className="grid grid-cols-1 gap-5">
      <PageHeader title={t("debts")} description={t("debtsHint")} actions={add} />
      {isLoading ? (
        <Skeleton className="h-48" />
      ) : debts.length === 0 ? (
        <EmptyState icon={WalletCards} title={t("noDebts")} description={t("noDebtsHint")} action={add} />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <StatCard label={t("ourDebtOutstanding")} value={money(outstanding)} icon={WalletCards} />
            <StatCard label={t("monthlyEmi")} value={money(emi)} icon={ArrowUpRight} tone="warning" />
            <StatCard label={t("totalInterest")} value={money(interest)} icon={Percent} tone="danger" />
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {debts.map((d) => (
              <DebtCard key={d.id} debt={d} />
            ))}
          </div>
        </>
      )}
    </div>
  )
}
