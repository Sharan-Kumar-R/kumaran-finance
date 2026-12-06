import { Languages } from "lucide-react"

import { useI18n, type Lang } from "@/i18n/LanguageProvider"
import { cn } from "@/lib/utils"

const OPTIONS: { value: Lang; label: string }[] = [
  { value: "en", label: "EN" },
  { value: "ta", label: "தமிழ்" },
]

export function LanguageToggle() {
  const { lang, setLang, t } = useI18n()
  return (
    <div role="radiogroup" aria-label={t("language")} className="flex items-center gap-1 rounded-lg border bg-muted p-0.5">
      <Languages className="ml-1.5 size-4 text-muted-foreground" aria-hidden />
      {OPTIONS.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={lang === o.value}
          onClick={() => setLang(o.value)}
          className={cn(
            "h-9 min-w-11 cursor-pointer rounded-md px-2.5 text-sm font-medium transition-colors",
            lang === o.value ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}
