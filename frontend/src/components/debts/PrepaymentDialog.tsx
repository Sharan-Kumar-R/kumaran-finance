import { useState, type FormEvent, type ReactNode } from "react"

import { DateField } from "@/components/common/DateField"
import { Field } from "@/components/common/Field"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { useFinanceMutation } from "@/hooks/queries"
import { useI18n } from "@/i18n/LanguageProvider"
import { api } from "@/lib/api"
import { todayIso } from "@/lib/format"
import type { Debt } from "@/lib/types"

export function PrepaymentDialog({ debt, trigger }: { debt: Debt; trigger: ReactNode }) {
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  const [amount, setAmount] = useState("")
  const [paidOn, setPaidOn] = useState(todayIso())
  const [note, setNote] = useState("")
  const save = useFinanceMutation(
    () => api.addPrepayment(debt.id, { amount: Number(amount), paid_on: paidOn, note: note.trim() || null }),
    t("prepaySaved"),
  )

  const submit = (e: FormEvent) => {
    e.preventDefault()
    save.mutate(undefined, { onSuccess: () => setOpen(false) })
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (next) {
          setAmount("")
          setPaidOn(todayIso())
          setNote("")
        }
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={submit} className="grid gap-4">
          <DialogHeader>
            <DialogTitle>{t("prepayTitle")}</DialogTitle>
            <DialogDescription>{t("prepayHint")}</DialogDescription>
          </DialogHeader>
          <Field id="pp-amount" label={t("amount")}>
            <Input id="pp-amount" required autoFocus type="number" inputMode="decimal" min="1" step="any" value={amount} onChange={(e) => setAmount(e.target.value)} />
          </Field>
          <Field id="pp-date" label={t("dateReceived")}>
            <DateField id="pp-date" value={paidOn} onChange={setPaidOn} />
          </Field>
          <Field id="pp-note" label={t("notes")}>
            <Input id="pp-note" value={note} onChange={(e) => setNote(e.target.value)} />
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
