import { useState, type FormEvent, type ReactNode } from "react"

import { DateField } from "@/components/common/DateField"
import { Field } from "@/components/common/Field"
import { LoadingButton } from "@/components/common/LoadingButton"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useFinanceMutation } from "@/hooks/queries"
import { useI18n } from "@/i18n/LanguageProvider"
import { api } from "@/lib/api"
import { money, round2, todayIso } from "@/lib/format"
import type { Loan, PaymentKind } from "@/lib/types"

interface PaymentFormDialogProps {
  trigger: ReactNode
  loan: Loan
}

export function PaymentFormDialog({ trigger, loan }: PaymentFormDialogProps) {
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  const [kind, setKind] = useState<PaymentKind>("interest")
  const [amount, setAmount] = useState("")
  const [paidOn, setPaidOn] = useState(todayIso())
  const [note, setNote] = useState("")
  const [splitExtra, setSplitExtra] = useState(true)
  const save = useFinanceMutation(
    () => api.addPayment(loan.id, { kind, amount: Number(amount), paid_on: paidOn, note: note.trim() || null, split_extra: canSplit && splitExtra }),
    t("paymentSaved"),
  )

  const s = loan.summary
  const perPeriod = s.monthly_interest
  const owed = s.interest_till_date
  const value = Number(amount) || 0
  const canSplit = kind === "interest" && value > owed + 0.5 && s.principal_outstanding > 0
  const principalPart = Math.min(value - owed, s.principal_outstanding)
  const interestPart = value - principalPart

  const reset = () => {
    setKind("interest")
    setAmount(perPeriod ? String(perPeriod) : "")
    setPaidOn(todayIso())
    setNote("")
    setSplitExtra(true)
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    save.mutate(undefined, { onSuccess: () => setOpen(false) })
  }

  const hint =
    kind === "interest"
      ? `${t("oneMonthHint", { v: money(perPeriod) })} · ${t("interestTillDate", { v: money(owed) })}`
      : t("balanceHint", { v: money(s.principal_outstanding) })

  const quick = [1, 2, 3, 6]

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (next) reset()
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90dvh] scroll-area overflow-y-auto sm:max-w-md">
        <form onSubmit={submit} className="grid gap-4">
          <DialogHeader>
            <DialogTitle>{t("paymentTitle")}</DialogTitle>
            <DialogDescription>
              {loan.borrower_name} · {t("loanOf", { v: money(loan.principal) })}
            </DialogDescription>
          </DialogHeader>
          <Tabs
            value={kind}
            onValueChange={(v) => {
              const next = v as PaymentKind
              setKind(next)
              setAmount(String(next === "interest" ? perPeriod : s.principal_outstanding))
            }}
          >
            <TabsList className="grid h-11 w-full grid-cols-2">
              <TabsTrigger value="interest">{t("interestTab")}</TabsTrigger>
              <TabsTrigger value="principal">{t("principalTab")}</TabsTrigger>
            </TabsList>
          </Tabs>
          <Field id="p-amount" label={t("amount")} hint={hint}>
            <Input id="p-amount" required autoFocus type="number" inputMode="decimal" min="0.01" step="any" value={amount} onChange={(e) => setAmount(e.target.value)} />
          </Field>
          {kind === "interest" && perPeriod > 0 && (
            <div className="flex flex-wrap gap-2">
              {quick.map((n) => (
                <Button key={n} type="button" variant="outline" size="sm" onClick={() => setAmount(String(round2(perPeriod * n)))}>
                  {n === 1 ? t("oneMonth") : t("nMonths", { n })}
                </Button>
              ))}
              {s.interest_pending > 0 && (
                <Button type="button" variant="outline" size="sm" onClick={() => setAmount(String(s.interest_pending))}>
                  {t("allDue", { v: money(s.interest_pending) })}
                </Button>
              )}
            </div>
          )}
          {canSplit && (
            <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-primary/30 bg-secondary/60 p-3">
              <input
                type="checkbox"
                className="mt-0.5 size-5 accent-[var(--primary)]"
                checked={splitExtra}
                onChange={(e) => setSplitExtra(e.target.checked)}
              />
              <span className="grid gap-0.5 text-sm">
                <span className="font-medium">{t("splitExtra")}</span>
                {splitExtra && (
                  <>
                    <span className="tabular-nums">{t("splitBreakdown", { i: money(interestPart), p: money(principalPart) })}</span>
                    <span className="text-muted-foreground tabular-nums">
                      {t("splitAfter", { v: money(((s.principal_outstanding - principalPart) * loan.interest_rate) / 100) })}
                    </span>
                  </>
                )}
              </span>
            </label>
          )}
          <Field id="p-date" label={t("dateReceived")}>
            <DateField id="p-date" value={paidOn} onChange={setPaidOn} />
          </Field>
          <Field id="p-note" label={t("notes")}>
            <Input id="p-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder={t("paymentNotePlaceholder")} />
          </Field>
          <DialogFooter>
            <LoadingButton type="submit" size="lg" loading={save.isPending}>
              {save.isPending ? t("saving") : t("savePayment")}
            </LoadingButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
