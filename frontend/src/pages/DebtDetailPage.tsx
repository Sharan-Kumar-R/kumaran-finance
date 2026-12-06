import { ArrowLeft, Lock, Pencil, PiggyBank, Trash2, Unlock, WalletCards } from "lucide-react"
import { useEffect, useRef } from "react"
import { Link, useNavigate, useParams } from "react-router-dom"

import { ConfirmDialog } from "@/components/common/ConfirmDialog"
import { EmptyState } from "@/components/common/EmptyState"
import { ExportButton } from "@/components/common/ExportButton"
import { DEBT_ICONS } from "@/components/debts/DebtCard"
import { DebtFormDialog } from "@/components/debts/DebtFormDialog"
import { PrepaymentDialog } from "@/components/debts/PrepaymentDialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useDebt, useFinanceMutation } from "@/hooks/queries"
import { useI18n } from "@/i18n/LanguageProvider"
import { api } from "@/lib/api"
import { downloadPdf, pdfDate, pdfMoney, tEn } from "@/lib/exportPdf"
import { fmtDate, money, shortDate } from "@/lib/format"
import { cn } from "@/lib/utils"
import { PageLoader } from "@/components/common/Loader"
import { ScrollArea } from "@/components/common/ScrollArea"

export function DebtDetailPage() {
  const { t, lang } = useI18n()
  const id = Number(useParams().id)
  const navigate = useNavigate()
  const { data: debt, isLoading, isError } = useDebt(id)
  const remove = useFinanceMutation(() => api.deleteDebt(id), t("debtDeleted"))
  const toggle = useFinanceMutation(() => api.updateDebt(id, { status: debt?.status === "active" ? "closed" : "active" }), t("debtUpdated"))
  const removePrepay = useFinanceMutation((pid: number) => api.deletePrepayment(pid), t("paymentRemoved"))
  const currentRow = useRef<HTMLTableRowElement>(null)
  const scrollBox = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const box = scrollBox.current
    const row = currentRow.current
    if (box && row) box.scrollTop += row.getBoundingClientRect().top - box.getBoundingClientRect().top - box.clientHeight / 2
  }, [debt?.id])

  if (isError) return <EmptyState icon={WalletCards} title={t("debtNotFound")} action={<Button asChild><Link to="/debts">{t("backToDebts")}</Link></Button>} />
  if (isLoading || !debt) return <PageLoader />

  const s = debt.summary
  const Icon = DEBT_ICONS[debt.kind]
  const firstUnpaid = debt.schedule.findIndex((r) => !r.paid)
  const stats = [
    { label: t("emi"), value: money(s.emi) },
    { label: t("outstanding"), value: money(s.outstanding) },
    { label: t("emisPaid"), value: `${s.emis_paid} / ${s.emis_total}` },
    { label: t("nextEmi"), value: shortDate(s.next_emi_date, lang) },
    { label: t("interestPaidSoFar"), value: money(s.interest_paid) },
    { label: t("totalInterest"), value: money(s.total_interest), tone: "text-danger" },
    { label: t("endsOn"), value: shortDate(s.end_date, lang) },
    ...(s.capitalised_interest > 0 ? [{ label: t("capitalised"), value: money(s.capitalised_interest), tone: "text-warning" }] : []),
  ]

  return (
    <div className="grid grid-cols-1 gap-5">
      <Button variant="ghost" asChild className="-ml-3 w-fit">
        <Link to="/debts">
          <ArrowLeft data-icon="inline-start" />
          {t("debts")}
        </Link>
      </Button>

      <Card className="py-4">
        <CardContent className="grid gap-4 px-4">
          <div className="flex flex-wrap items-start gap-3">
            <div className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
              <Icon className="size-6" aria-hidden />
            </div>
            <div className="min-w-0 flex-1">
              <h1 className="text-2xl font-semibold tracking-tight">{debt.lender}</h1>
              <p className="text-sm text-muted-foreground">
                {t(`kind_${debt.kind}`)} · {money(debt.principal)} · {debt.annual_rate}% · {t("tenureHint", { y: Math.round((debt.tenure_months / 12) * 10) / 10 })}
                {debt.account_ref && ` · ${debt.account_ref}`}
              </p>
              {debt.notes && <p className="mt-1 text-sm">{debt.notes}</p>}
            </div>
            {debt.status === "closed" && <Badge variant="outline">{t("closed")}</Badge>}
          </div>

          {s.in_moratorium && (
            <p className="rounded-lg bg-warning-soft px-3 py-2 text-sm text-warning">{t("moratoriumNote", { v: money(s.capitalised_interest) })}</p>
          )}

          <div className="grid gap-1">
            <Progress value={s.progress * 100} aria-label={t("paidOff", { p: Math.round(s.progress * 100) })} />
            <p className="text-xs text-muted-foreground">
              {t("paidOff", { p: Math.round(s.progress * 100) })} · {t("emisLeft", { n: s.emis_left })}
            </p>
          </div>

          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-lg bg-muted p-3 sm:grid-cols-4">
            {stats.map((st) => (
              <div key={st.label}>
                <dt className="text-xs text-muted-foreground">{st.label}</dt>
                <dd className={cn("font-semibold tabular-nums", st.tone)}>{st.value}</dd>
              </div>
            ))}
          </dl>

          <div className="flex flex-wrap gap-2">
            {debt.status === "active" && (
              <PrepaymentDialog
                debt={debt}
                trigger={
                  <Button className="flex-1 sm:flex-none">
                    <PiggyBank data-icon="inline-start" />
                    {t("prepay")}
                  </Button>
                }
              />
            )}
            <div className="flex gap-2 sm:ml-auto">
              <DebtFormDialog
                debt={debt}
                trigger={
                  <Button variant="outline" size="icon" aria-label={t("editDebt")}>
                    <Pencil />
                  </Button>
                }
              />
              <Button
                variant="outline"
                size="icon"
                aria-label={debt.status === "active" ? t("markClosed") : t("markActive")}
                title={debt.status === "active" ? t("markClosed") : t("markActive")}
                onClick={() => toggle.mutate(undefined)}
              >
                {debt.status === "active" ? <Lock /> : <Unlock />}
              </Button>
              <ConfirmDialog
                title={t("deleteDebtTitle")}
                description={t("deleteDebtBody")}
                onConfirm={() => remove.mutate(undefined, { onSuccess: () => navigate("/debts") })}
                trigger={
                  <Button variant="outline" size="icon" aria-label={t("deleteDebtTitle")} className="text-danger">
                    <Trash2 />
                  </Button>
                }
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-5 lg:grid-cols-[1fr_2fr]">
        <Card className="gap-2 py-4">
          <CardHeader className="px-4">
            <CardTitle>{t("prepayments")}</CardTitle>
          </CardHeader>
          <CardContent className="px-0">
            {debt.prepayments.length === 0 ? (
              <p className="px-4 py-6 text-center text-sm text-muted-foreground">{t("noPrepayments")}</p>
            ) : (
              <ul className="divide-y">
                {debt.prepayments.map((p) => (
                  <li key={p.id} className="flex items-center gap-3 px-4 py-2.5">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold tabular-nums">{money(p.amount)}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {shortDate(p.paid_on, lang)}
                        {p.note && ` · ${p.note}`}
                      </p>
                    </div>
                    <ConfirmDialog
                      title={t("removePaymentTitle")}
                      description={t("removePaymentBody", { v: money(p.amount), d: shortDate(p.paid_on, lang) })}
                      confirmLabel={t("remove")}
                      onConfirm={() => removePrepay.mutate(p.id)}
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
          <CardHeader className="flex flex-row items-center justify-between gap-2 px-4">
            <CardTitle>{t("scheduleTitle")}</CardTitle>
            <ExportButton
              compact
              onExport={() =>
                downloadPdf({
                  filename: `emi-${debt.lender.replace(/\W+/g, "-")}`,
                  title: `${debt.lender} - ${tEn(`kind_${debt.kind}`)}`,
                  subtitle: `${pdfMoney(debt.principal)} | ${debt.annual_rate}% | ${tEn("tenureHint", { y: Math.round((debt.tenure_months / 12) * 10) / 10 })}${debt.account_ref ? ` | ${debt.account_ref}` : ""}`,
                  sections: [
                    {
                      summary: [
                        [tEn("emi"), pdfMoney(s.emi)],
                        [tEn("outstanding"), pdfMoney(s.outstanding)],
                        [tEn("emisPaid"), `${s.emis_paid} / ${s.emis_total}`],
                        [tEn("nextEmi"), pdfDate(s.next_emi_date)],
                        [tEn("totalInterest"), pdfMoney(s.total_interest)],
                        [tEn("endsOn"), pdfDate(s.end_date)],
                      ],
                    },
                    {
                      title: tEn("scheduleTitle"),
                      head: ["#", tEn("dueDate"), tEn("opening"), tEn("emi"), tEn("principalCol"), tEn("interestCol"), tEn("prepay"), tEn("closingCol")],
                      numericColumns: [0, 2, 3, 4, 5, 6, 7],
                      body: debt.schedule.map((r) => [r.index, pdfDate(r.due_date), pdfMoney(r.opening_balance), pdfMoney(r.emi), pdfMoney(r.principal), pdfMoney(r.interest), r.prepayment ? pdfMoney(r.prepayment) : "", pdfMoney(r.closing_balance)]),
                    },
                  ],
                })
              }
            />
          </CardHeader>
          <CardContent className="px-0">
            <ScrollArea ref={scrollBox} axis="both" className="max-h-[32rem]">
            <Table>
              <TableHeader className="sticky top-0 z-10 bg-card">
                <TableRow>
                  <TableHead className="hidden pl-4 sm:table-cell">#</TableHead>
                  <TableHead className="pl-4 sm:pl-2">{t("due")}</TableHead>
                  <TableHead className="text-right">{t("emi")}</TableHead>
                  <TableHead className="hidden text-right sm:table-cell">{t("principalCol")}</TableHead>
                  <TableHead className="text-right">{t("interestCol")}</TableHead>
                  <TableHead className="pr-4 text-right">{t("closingCol")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {debt.schedule.map((r, i) => (
                  <TableRow
                    key={r.index}
                    ref={i === firstUnpaid ? currentRow : undefined}
                    className={cn(r.paid && "text-muted-foreground", i === firstUnpaid && "bg-secondary font-medium")}
                  >
                    <TableCell className="hidden pl-4 tabular-nums sm:table-cell">{r.index}</TableCell>
                    <TableCell className="pl-4 whitespace-nowrap sm:pl-2">
                      {fmtDate(r.due_date, "MMM yy", lang)}
                      {r.prepayment > 0 && <span className="block text-xs text-success">+{money(r.prepayment)}</span>}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{money(r.emi)}</TableCell>
                    <TableCell className="hidden text-right tabular-nums sm:table-cell">{money(r.principal)}</TableCell>
                    <TableCell className="text-right tabular-nums">{money(r.interest)}</TableCell>
                    <TableCell className="pr-4 text-right tabular-nums">{money(r.closing_balance)}</TableCell>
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
