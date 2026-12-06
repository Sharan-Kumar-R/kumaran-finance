import { Moon, Sun } from "lucide-react"

import { Button } from "@/components/ui/button"
import { useI18n } from "@/i18n/LanguageProvider"
import { useTheme } from "@/providers/ThemeProvider"

export function ThemeToggle() {
  const { t } = useI18n()
  const { theme, toggleTheme } = useTheme()
  const label = theme === "dark" ? t("lightMode") : t("darkMode")
  return (
    <Button
      variant="ghost"
      size="icon"
      className="size-10 text-muted-foreground hover:text-foreground"
      onClick={toggleTheme}
      aria-label={label}
      title={label}
    >
      {theme === "dark" ? <Sun className="size-5" aria-hidden /> : <Moon className="size-5" aria-hidden />}
    </Button>
  )
}
