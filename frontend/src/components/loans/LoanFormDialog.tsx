import { useState, type FormEvent, type ReactNode } from "react"

import { DateField } from "@/components/common/DateField"
import { Field } from "@/components/common/Field"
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { useBorrowers, useFinanceMutation } from "@/hooks/queries"
import { useI18n } from "@/i18n/LanguageProvider"
import { api } from "@/lib/api"
import { money, round2, todayIso } from "@/lib/format"
import type { Loan } from "@/lib/types"

interface LoanFormDialogProps {
  trigger: ReactNode
  borrowerId?: number
  loan?: Loan
}

interface FormState {
  borrower_id: string
  principal: string
  interest_rate: string
  start_date: string
  advance_interest: boolean
  pronote_date: string
  collateral: string
  notes: string
}

const initial = (borrowerId?: number, loan?: Loan): FormState => ({
  borrower_id: String(loan?.borrower_id ?? borrowerId ?? ""),
  principal: loan ? String(loan.principal) : "",
  interest_rate: loan ? String(loan.interest_rate) : "2",
  start_date: loan?.start_date ?? todayIso(),
  advance_interest: false,
  pronote_date: loan?.pronote_date ?? "",
  collateral: loan?.collateral ?? "",
  notes: loan?.notes ?? "",
})

export function LoanFormDialog({ trigger, borrowerId, loan }: LoanFormDialogProps) {
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState<FormState>(initial(borrowerId, loan))
  const borrowers = useBorrowers()
  const save = useFinanceMutation(
    (f: FormState) => {
      const body = {
        principal: Number(f.principal),
        interest_rate: Number(f.interest_rate),
        start_date: f.start_date,
        pronote_date: f.pronote_date || null,
        collateral: f.collateral.trim() || null,
        notes: f.notes.trim() || null,
      }
      return loan
        ? api.updateLoan(loan.id, body)
        : api.createLoan({ ...body, borrower_id: Number(f.borrower_id), advance_interest: f.advance_interest })
    },
    loan ? t("loanUpdated") : t("loanAdded"),
  )

  const set = (key: keyof FormState) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value }))

  const principal = Number(form.principal) || 0
  const rate = Number(form.interest_rate) || 0
  const monthly = round2((principal * rate) / 100)
  const pickBorrower = !borrowerId && !loan

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!form.borrower_id) return
    save.mutate(form, { onSuccess: () => setOpen(false) })
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (next) setForm(initial(borrowerId, loan))
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
        <form onSubmit={submit} className="grid gap-4">
          <DialogHeader>
            <DialogTitle>{loan ? t("editLoan") : t("giveNewLoan")}</DialogTitle>
            <DialogDescription>{t("loanFormHint")}</DialogDescription>
          </DialogHeader>

          {pickBorrower && (
            <Field id="l-borrower" label={t("person")}>
              <Select value={form.borrower_id} onValueChange={(v) => setForm((f) => ({ ...f, borrower_id: v }))}>
                <SelectTrigger id="l-borrower" className="w-full">
                  <SelectValue placeholder={t("choosePerson")} />
                </SelectTrigger>
                <SelectContent>
                  {borrowers.data?.map((b) => (
                    <SelectItem key={b.id} value={String(b.id)}>
                      {b.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          )}

          <Field id="l-principal" label={t("amountGiven")}>
            <Input id="l-principal" required type="number" inputMode="decimal" min="1" step="any" value={form.principal} onChange={set("principal")} />
          </Field>

          <Field id="l-rate" label={t("vattiRate")} hint={t("vattiRateHint", { r: rate, y: round2(rate * 12) })}>
            <div className="relative">
              <Input id="l-rate" required type="number" inputMode="decimal" min="0" max="100" step="any" className="pr-9" value={form.interest_rate} onChange={set("interest_rate")} />
              <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground">%</span>
            </div>
          </Field>
          <p className="-mt-2 rounded-lg bg-secondary px-3 py-2 text-sm text-secondary-foreground">
            {t("monthlyInterest")}: <span className="font-semibold tabular-nums">{money(monthly)}</span>
          </p>
          {!loan && (
            <label className="flex cursor-pointer items-start gap-3 rounded-lg border p-3">
              <input
                type="checkbox"
                className="mt-0.5 size-5 accent-[var(--primary)]"
                checked={form.advance_interest}
                onChange={(e) => setForm((f) => ({ ...f, advance_interest: e.target.checked }))}
              />
              <span className="grid gap-0.5 text-sm">
                <span className="font-medium">{t("munVatti")}</span>
                {form.advance_interest && monthly > 0 && (
                  <span className="text-muted-foreground">{t("munVattiHint", { cash: money(principal - monthly), int: money(monthly) })}</span>
                )}
              </span>
            </label>
          )}
          <Field id="l-date" label={t("dateGiven")}>
            <DateField id="l-date" value={form.start_date} onChange={(v) => setForm((f) => ({ ...f, start_date: v }))} />
          </Field>
          <Field id="l-collateral" label={t("collateral")} hint={t("collateralHint")}>
            <Input id="l-collateral" value={form.collateral} onChange={set("collateral")} />
          </Field>
          <Field id="l-pronote" label={t("pronoteDate")} hint={t("pronoteDateHint")}>
            <DateField id="l-pronote" clearable placeholder={t("sameAsDateGiven")} value={form.pronote_date} onChange={(v) => setForm((f) => ({ ...f, pronote_date: v }))} />
          </Field>
          <Field id="l-notes" label={t("notes")}>
            <Textarea id="l-notes" rows={2} value={form.notes} onChange={set("notes")} />
          </Field>
          <DialogFooter>
            <Button type="submit" size="lg" disabled={save.isPending || !form.borrower_id}>
              {save.isPending ? t("saving") : t("saveLoan")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
