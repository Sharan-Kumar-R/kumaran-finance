import { Spinner } from "@/components/ui/spinner"
import { useI18n } from "@/i18n/LanguageProvider"
import { cn } from "@/lib/utils"

interface PageLoaderProps {
  className?: string
  fullScreen?: boolean
}

export function PageLoader({ className, fullScreen }: PageLoaderProps) {
  const { t } = useI18n()
  return (
    <div className={cn("flex items-center justify-center", fullScreen ? "min-h-dvh" : "min-h-48", className)}>
      <Spinner className="size-7 text-primary" aria-label={t("loading")} />
    </div>
  )
}
