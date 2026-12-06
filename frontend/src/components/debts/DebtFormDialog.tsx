import { addMonths, format, parseISO } from "date-fns"
import { useState, type FormEvent, type ReactNode } from "react"

import { DateField } from "@/components/common/DateField"
import { Field } from "@/components/common/Field"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { useFinanceMutation } from "@/hooks/queries"
import { useI18n } from "@/i18n/LanguageProvider"
import { api } from "@/lib/api"
import { capitalisedInterest, standardEmi } from "@/lib/emi"
import { money, todayIso } from "@/lib/format"
import type { Debt, DebtKind } from "@/lib/types"

export const DEBT_KINDS: DebtKind[] = ["home", "education", "vehicle", "gold", "personal", "other"]

interface DebtFormDialogProps {
  trigger: ReactNode
  debt?: Debt
}

interface FormState {
  lender: string
  kind: DebtKind
  account_ref: string
  principal: string
  annual_rate: string
  tenure_months: string
  disbursed_on: string
  emi_start_date: string
  emi_override: string
  notes: string
}

const initial = (d?: Debt): FormState => {
  const today = todayIso()
  return {
    lender: d?.lender ?? "",
    kind: d?.kind ?? "home",
    account_ref: d?.account_ref ?? "",
    principal: d ? String(d.principal) : "",
    annual_rate: d ? String(d.annual_rate) : "",
    tenure_months: d ? String(d.tenure_months) : "",
    disbursed_on: d?.disbursed_on ?? today,
    emi_start_date: d?.emi_start_date ?? format(addMonths(parseISO(today), 1), "yyyy-MM-dd"),
    emi_override: d?.emi_override ? String(d.emi_override) : "",
    notes: d?.notes ?? "",
  }
}

export function DebtFormDialog({ trigger, debt }: DebtFormDialogProps) {
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState<FormState>(initial(debt))
  const save = useFinanceMutation(
    (f: FormState) => {
      const body = {
        lender: f.lender.trim(),
        kind: f.kind,
        account_ref: f.account_ref.trim() || null,
        principal: Number(f.principal),
        annual_rate: Number(f.annual_rate),
        tenure_months: Number(f.tenure_months),
        disbursed_on: f.disbursed_on,
        emi_start_date: f.emi_start_date,
        emi_override: f.emi_override ? Number(f.emi_override) : null,
        notes: f.notes.trim() || null,
      }
      return debt ? api.updateDebt(debt.id, body) : api.createDebt(body)
    },
    debt ? t("debtUpdated") : t("debtAdded"),
  )
  const set = (key: keyof FormState) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value }))

  const principal = Number(form.principal) || 0
  const rate = Number(form.annual_rate) || 0
  const months = Number(form.tenure_months) || 0
  const cap = capitalisedInterest(principal, rate, form.disbursed_on, form.emi_start_date)
  const emi = standardEmi(principal + cap, rate, months)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    save.mutate(form, { onSuccess: () => setOpen(false) })
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (next) setForm(initial(debt))
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
        <form onSubmit={submit} className="grid gap-4">
          <DialogHeader>
            <DialogTitle>{debt ? t("editDebt") : t("addDebt")}</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-3">
            <Field id="d-kind" label={t("debtKind")}>
              <Select value={form.kind} onValueChange={(v) => setForm((f) => ({ ...f, kind: v as DebtKind }))}>
                <SelectTrigger id="d-kind" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {DEBT_KINDS.map((k) => (
                    <SelectItem key={k} value={k}>
                      {t(`kind_${k}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field id="d-lender" label={t("lender")}>
              <Input id="d-lender" required value={form.lender} onChange={set("lender")} placeholder="SBI, IOB…" />
            </Field>
          </div>
          <Field id="d-principal" label={t("loanAmount")}>
            <Input id="d-principal" required type="number" inputMode="decimal" min="1" step="any" value={form.principal} onChange={set("principal")} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field id="d-rate" label={t("annualRate")}>
              <Input id="d-rate" required type="number" inputMode="decimal" min="0" max="60" step="any" value={form.annual_rate} onChange={set("annual_rate")} />
            </Field>
            <Field id="d-tenure" label={t("tenureMonths")} hint={months ? t("tenureHint", { y: Math.round((months / 12) * 10) / 10 }) : undefined}>
              <Input id="d-tenure" required type="number" inputMode="numeric" min="1" max="600" step="1" value={form.tenure_months} onChange={set("tenure_months")} />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field id="d-disbursed" label={t("disbursedOn")}>
              <DateField id="d-disbursed" value={form.disbursed_on} onChange={(v) => setForm((f) => ({ ...f, disbursed_on: v }))} />
            </Field>
            <Field id="d-emi-start" label={t("firstEmiOn")}>
              <DateField id="d-emi-start" min={form.disbursed_on} value={form.emi_start_date} onChange={(v) => setForm((f) => ({ ...f, emi_start_date: v }))} />
            </Field>
          </div>
          <p className="-mt-2 text-xs text-muted-foreground">{t("firstEmiHint")}</p>
          {cap > 0 && (
            <p className="rounded-lg bg-warning-soft px-3 py-2 text-sm text-warning">
              {t("capitalised")}: <span className="font-semibold tabular-nums">{money(cap)}</span>
            </p>
          )}
          <Field id="d-emi" label={t("emiOverride")} hint={t("emiOverrideHint", { v: money(Math.round(emi * 100) / 100) })}>
            <Input id="d-emi" type="number" inputMode="decimal" min="1" step="any" value={form.emi_override} onChange={set("emi_override")} />
          </Field>
          <Field id="d-ref" label={t("accountRef")}>
            <Input id="d-ref" value={form.account_ref} onChange={set("account_ref")} />
          </Field>
          <Field id="d-notes" label={t("notes")}>
            <Textarea id="d-notes" rows={2} value={form.notes} onChange={set("notes")} />
          </Field>
          <DialogFooter>
            <Button type="submit" size="lg" disabled={save.isPending}>
              {save.isPending ? t("saving") : t("save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
