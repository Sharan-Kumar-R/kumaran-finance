import { BookOpen, Car, ChevronRight, Coins, Home, Landmark, User } from "lucide-react"
import { Link } from "react-router-dom"

import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { useI18n } from "@/i18n/LanguageProvider"
import { money, shortDate } from "@/lib/format"
import type { Debt, DebtKind } from "@/lib/types"

export const DEBT_ICONS: Record<DebtKind, typeof Home> = {
  home: Home,
  education: BookOpen,
  vehicle: Car,
  gold: Coins,
  personal: User,
  other: Landmark,
}

export function DebtCard({ debt }: { debt: Debt }) {
  const { t, lang } = useI18n()
  const s = debt.summary
  const Icon = DEBT_ICONS[debt.kind]
  const closed = debt.status === "closed" || s.outstanding <= 0
  return (
    <Link to={`/debts/${debt.id}`} className="block min-w-0 cursor-pointer">
      <Card className="gap-0 py-0 transition-colors hover:bg-muted/40">
        <CardContent className="grid grid-cols-1 gap-3 p-4">
          <div className="flex items-start gap-3">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
              <Icon className="size-5" aria-hidden />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-lg font-semibold">{debt.lender}</p>
              <p className="text-sm text-muted-foreground">
                {t(`kind_${debt.kind}`)} · {debt.annual_rate}% · {money(debt.principal)}
              </p>
            </div>
            {closed ? (
              <Badge variant="outline">{t("closed")}</Badge>
            ) : s.in_moratorium ? (
              <Badge className="border-transparent bg-warning-soft text-warning">{t("moratorium")}</Badge>
            ) : (
              <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
            )}
          </div>
          <div className="grid grid-cols-3 gap-2 text-sm">
            <div className="min-w-0">
              <p className="truncate text-xs text-muted-foreground">{t("emi")}</p>
              <p className="truncate font-semibold tabular-nums">{money(s.emi)}</p>
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs text-muted-foreground">{t("outstanding")}</p>
              <p className="truncate font-semibold tabular-nums">{money(s.outstanding)}</p>
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs text-muted-foreground">{t("nextEmi")}</p>
              <p className="truncate font-semibold tabular-nums">{shortDate(s.next_emi_date, lang)}</p>
            </div>
          </div>
          <div className="grid gap-1">
            <Progress value={s.progress * 100} aria-label={t("paidOff", { p: Math.round(s.progress * 100) })} />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>{t("paidOff", { p: Math.round(s.progress * 100) })}</span>
              <span>{t("emisLeft", { n: s.emis_left })}</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  )
}
