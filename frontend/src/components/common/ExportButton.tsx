import { Download } from "lucide-react"

import { Button } from "@/components/ui/button"
import { useI18n } from "@/i18n/LanguageProvider"
import { cn } from "@/lib/utils"

interface ExportButtonProps {
  onExport: () => void
  disabled?: boolean
  compact?: boolean
  className?: string
}

export function ExportButton({ onExport, disabled, compact = false, className }: ExportButtonProps) {
  const { t } = useI18n()
  return (
    <Button
      type="button"
      variant="outline"
      size={compact ? "icon" : "default"}
      onClick={onExport}
      disabled={disabled}
      aria-label={t("export")}
      title={t("exportHint")}
      className={cn("h-11 shrink-0 bg-card", compact && "w-11", className)}
    >
      <Download data-icon={compact ? undefined : "inline-start"} />
      {!compact && t("export")}
    </Button>
  )
}
