import { Languages } from "lucide-react"

import { Button } from "@/components/ui/button"
import { useI18n } from "@/i18n/LanguageProvider"

export function LanguageToggle() {
  const { lang, setLang, t } = useI18n()
  const label = lang === "en" ? t("switchToTamil") : t("switchToEnglish")
  return (
    <Button
      variant="ghost"
      size="icon"
      className="size-10 text-muted-foreground hover:text-foreground"
      onClick={() => setLang(lang === "en" ? "ta" : "en")}
      aria-label={label}
      title={label}
    >
      <Languages className="size-5" aria-hidden />
    </Button>
  )
}
