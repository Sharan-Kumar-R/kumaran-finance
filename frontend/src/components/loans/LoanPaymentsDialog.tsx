import { ReceiptIndianRupee, Trash2 } from "lucide-react"

import { ConfirmDialog } from "@/components/common/ConfirmDialog"
import { ScrollArea } from "@/components/common/ScrollArea"
import { SectionButton } from "@/components/loans/SectionButton"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { useFinanceMutation } from "@/hooks/queries"
import { useI18n } from "@/i18n/LanguageProvider"
import { api } from "@/lib/api"
import { money, shortDate } from "@/lib/format"
import type { Payment } from "@/lib/types"

interface LoanPaymentsDialogProps {
  borrowerName: string
  payments: Payment[]
}

export function LoanPaymentsDialog({ borrowerName, payments }: LoanPaymentsDialogProps) {
  const { t, lang } = useI18n()
  const removePayment = useFinanceMutation((paymentId: number) => api.deletePayment(paymentId), t("paymentRemoved"))
  const total = payments.reduce((sum, p) => sum + p.amount, 0)
  const detail = payments.length === 0 ? t("noPayments") : t("paymentsSummary", { n: payments.length, v: money(total) })

  return (
    <Dialog>
      <DialogTrigger asChild>
        <SectionButton icon={ReceiptIndianRupee} title={t("paymentsReceived")} detail={detail} />
      </DialogTrigger>
      <DialogContent className="flex max-h-[90dvh] flex-col gap-3 p-0 sm:max-w-md">
        <DialogHeader className="px-5 pt-5">
          <DialogTitle>{t("paymentsReceived")}</DialogTitle>
          <DialogDescription>
            {borrowerName} · {detail}
          </DialogDescription>
        </DialogHeader>
        {payments.length === 0 ? (
          <p className="px-5 pb-8 pt-2 text-center text-sm text-muted-foreground">{t("noPayments")}</p>
        ) : (
          <ScrollArea className="min-h-0 flex-1 border-t pb-2">
            <ul className="divide-y">
              {payments.map((p) => (
                <li key={p.id} className="flex items-center gap-3 px-5 py-2.5">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold tabular-nums">{money(p.amount)}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {shortDate(p.paid_on, lang)}
                      {p.note && ` · ${p.note}`}
                    </p>
                  </div>
                  <Badge variant={p.kind === "interest" ? "secondary" : "outline"}>{p.kind === "interest" ? t("interestTab") : t("principalTab")}</Badge>
                  <ConfirmDialog
                    title={t("removePaymentTitle")}
                    description={t("removePaymentBody", { v: money(p.amount), d: shortDate(p.paid_on, lang) })}
                    confirmLabel={t("remove")}
                    onConfirm={() => removePayment.mutate(p.id)}
                    trigger={
                      <Button variant="ghost" size="icon" aria-label={t("removePaymentTitle")} className="text-muted-foreground hover:text-danger">
                        <Trash2 />
                      </Button>
                    }
                  />
                </li>
              ))}
            </ul>
          </ScrollArea>
        )}
      </DialogContent>
    </Dialog>
  )
}
