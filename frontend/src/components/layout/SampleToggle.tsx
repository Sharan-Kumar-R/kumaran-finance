import { Switch } from "@/components/ui/switch"
import { useI18n } from "@/i18n/LanguageProvider"
import { useSampleMode } from "@/providers/SampleModeProvider"

export function SampleToggle() {
  const { t } = useI18n()
  const { sample, setSample } = useSampleMode()
  return (
    <label className="flex h-10 cursor-pointer items-center gap-2 rounded-lg px-2 text-sm font-medium text-muted-foreground hover:text-foreground" title={t("sampleData")}>
      <span className="hidden sm:inline">{t("sampleData")}</span>
      <span className="sm:hidden">{t("sampleShort")}</span>
      <Switch checked={sample} onCheckedChange={setSample} aria-label={t("sampleData")} />
    </label>
  )
}
