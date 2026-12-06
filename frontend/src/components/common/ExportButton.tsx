import { Download } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { useI18n } from "@/i18n/LanguageProvider"
import { cn } from "@/lib/utils"

interface ExportButtonProps {
  onExport: () => void | Promise<void>
  disabled?: boolean
  compact?: boolean
  className?: string
}

export function ExportButton({ onExport, disabled, compact = false, className }: ExportButtonProps) {
  const { t } = useI18n()
  const [busy, setBusy] = useState(false)

  async function run() {
    setBusy(true)
    try {
      await onExport()
    } catch {
      toast.error(t("somethingWrong"))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Button
      type="button"
      variant="outline"
      size={compact ? "icon" : "default"}
      onClick={run}
      disabled={disabled || busy}
      aria-busy={busy}
      aria-label={t("export")}
      title={t("exportHint")}
      className={cn("h-11 shrink-0 bg-card", compact && "w-11", className)}
    >
      {busy ? <Spinner role="presentation" aria-hidden /> : <Download data-icon={compact ? undefined : "inline-start"} />}
      {!compact && t("export")}
    </Button>
  )
}
