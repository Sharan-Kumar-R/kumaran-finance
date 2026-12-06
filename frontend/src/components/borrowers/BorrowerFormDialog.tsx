import { useState, type FormEvent, type ReactNode } from "react"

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
import { Textarea } from "@/components/ui/textarea"
import { useFinanceMutation } from "@/hooks/queries"
import { useI18n } from "@/i18n/LanguageProvider"
import { api } from "@/lib/api"
import type { Borrower, BorrowerInput } from "@/lib/types"

interface BorrowerFormDialogProps {
  trigger: ReactNode
  borrower?: Borrower
  onSaved?: (borrower: Borrower) => void
}

const blank = (b?: Borrower): BorrowerInput => ({
  name: b?.name ?? "",
  phone: b?.phone ?? "",
  address: b?.address ?? "",
  notes: b?.notes ?? "",
})

export function BorrowerFormDialog({ trigger, borrower, onSaved }: BorrowerFormDialogProps) {
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState<BorrowerInput>(blank(borrower))
  const save = useFinanceMutation(
    (data: BorrowerInput) => (borrower ? api.updateBorrower(borrower.id, data) : api.createBorrower(data)),
    borrower ? t("personUpdated") : t("personAdded"),
  )

  const set = (key: keyof BorrowerInput) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [key]: e.target.value }))

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const clean = Object.fromEntries(
      Object.entries(form).map(([k, v]) => [k, typeof v === "string" ? v.trim() || null : v]),
    ) as BorrowerInput
    save.mutate(clean, {
      onSuccess: (saved) => {
        setOpen(false)
        onSaved?.(saved)
      },
    })
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (next) setForm(blank(borrower))
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
        <form onSubmit={submit} className="grid gap-4">
          <DialogHeader>
            <DialogTitle>{borrower ? t("editPerson") : t("addPerson")}</DialogTitle>
            <DialogDescription>{t("personFormHint")}</DialogDescription>
          </DialogHeader>
          <Field id="b-name" label={t("name")}>
            <Input id="b-name" required autoFocus value={form.name} onChange={set("name")} />
          </Field>
          <Field id="b-phone" label={t("phone")}>
            <Input id="b-phone" type="tel" inputMode="tel" value={form.phone ?? ""} onChange={set("phone")} placeholder="98xxxxxxxx" />
          </Field>
          <Field id="b-address" label={t("address")}>
            <Input id="b-address" value={form.address ?? ""} onChange={set("address")} />
          </Field>
          <Field id="b-notes" label={t("notes")}>
            <Textarea id="b-notes" rows={2} value={form.notes ?? ""} onChange={set("notes")} />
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
