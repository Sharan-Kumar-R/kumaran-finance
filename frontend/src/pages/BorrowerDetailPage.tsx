import { ArrowLeft, MapPin, Pencil, Phone, Plus, StickyNote, Trash2, Wallet } from "lucide-react"
import { Link, useNavigate, useParams } from "react-router-dom"

import { BorrowerFormDialog } from "@/components/borrowers/BorrowerFormDialog"
import { ConfirmDialog } from "@/components/common/ConfirmDialog"
import { EmptyState } from "@/components/common/EmptyState"
import { LoanCard } from "@/components/loans/LoanCard"
import { LoanFormDialog } from "@/components/loans/LoanFormDialog"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { useBorrower, useFinanceMutation } from "@/hooks/queries"
import { useI18n } from "@/i18n/LanguageProvider"
import { api } from "@/lib/api"
import { money } from "@/lib/format"
import { PageLoader } from "@/components/common/Loader"

export function BorrowerDetailPage() {
  const { t } = useI18n()
  const id = Number(useParams().id)
  const navigate = useNavigate()
  const { data, isLoading, isError } = useBorrower(id)
  const remove = useFinanceMutation(() => api.deleteBorrower(id), t("personDeleted"))

  if (isError) return <EmptyState icon={Wallet} title={t("personNotFound")} action={<Button asChild><Link to="/people">{t("backToPeople")}</Link></Button>} />
  if (isLoading || !data) return <PageLoader />

  const newLoan = (
    <LoanFormDialog
      borrowerId={data.id}
      trigger={
        <Button>
          <Plus data-icon="inline-start" />
          {t("newLoan")}
        </Button>
      }
    />
  )

  return (
    <div className="grid grid-cols-1 gap-5">
      <Button variant="ghost" asChild className="-ml-3 w-fit">
        <Link to="/people">
          <ArrowLeft data-icon="inline-start" />
          {t("people")}
        </Link>
      </Button>

      <Card className="py-4">
        <CardContent className="grid gap-4 px-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h1 className="text-2xl font-semibold tracking-tight">{data.name}</h1>
              <div className="mt-1 grid gap-1 text-sm text-muted-foreground">
                {data.phone && (
                  <a href={`tel:${data.phone}`} className="-my-2 flex min-h-11 w-fit items-center gap-1.5 hover:text-primary">
                    <Phone className="size-4" aria-hidden />
                    {data.phone}
                  </a>
                )}
                {data.address && (
                  <span className="flex items-center gap-1.5">
                    <MapPin className="size-4" aria-hidden />
                    {data.address}
                  </span>
                )}
                {data.notes && (
                  <span className="flex items-center gap-1.5">
                    <StickyNote className="size-4" aria-hidden />
                    {data.notes}
                  </span>
                )}
              </div>
            </div>
            <div className="flex gap-2">
              <BorrowerFormDialog
                borrower={data}
                trigger={
                  <Button variant="outline" size="icon" aria-label={t("editPerson")}>
                    <Pencil />
                  </Button>
                }
              />
              <ConfirmDialog
                title={t("deletePersonTitle", { name: data.name })}
                description={t("deletePersonBody")}
                onConfirm={() => remove.mutate(undefined, { onSuccess: () => navigate("/people") })}
                trigger={
                  <Button variant="outline" size="icon" aria-label={t("deletePerson")} className="text-danger">
                    <Trash2 />
                  </Button>
                }
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3 rounded-lg bg-muted p-3 text-sm">
            <div>
              <p className="text-muted-foreground">{t("totalGiven")}</p>
              <p className="font-semibold tabular-nums">{money(data.total_given)}</p>
            </div>
            <div>
              <p className="text-muted-foreground">{t("balance")}</p>
              <p className="font-semibold tabular-nums">{money(data.principal_outstanding)}</p>
            </div>
            <div>
              <p className="text-muted-foreground">{t("dueCol")}</p>
              <p className={`font-semibold tabular-nums ${data.interest_pending > 0 ? "text-danger" : ""}`}>{money(data.interest_pending)}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">{t("loans")}</h2>
        {data.loans.length > 0 && newLoan}
      </div>
      {data.loans.length === 0 ? (
        <EmptyState icon={Wallet} title={t("noLoansYet")} description={t("noLoansYetHint")} action={newLoan} />
      ) : (
        <div className="grid gap-3">
          {data.loans.map((loan) => (
            <LoanCard key={loan.id} loan={loan} />
          ))}
        </div>
      )}
    </div>
  )
}
