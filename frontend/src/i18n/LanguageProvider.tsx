import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react"

import { en, type TranslationKey } from "@/i18n/en"
import { ta } from "@/i18n/ta"

export type Lang = "en" | "ta"
type Vars = Record<string, string | number>

const DICTS: Record<Lang, Record<TranslationKey, string>> = { en, ta }
const STORAGE_KEY = "kf-lang"

interface LanguageContextValue {
  lang: Lang
  setLang: (lang: Lang) => void
  t: (key: TranslationKey, vars?: Vars) => string
}

const LanguageContext = createContext<LanguageContextValue | null>(null)

function initialLang(): Lang {
  const saved = typeof localStorage !== "undefined" ? localStorage.getItem(STORAGE_KEY) : null
  return saved === "ta" ? "ta" : "en"
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initialLang)

  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  const setLang = useCallback((next: Lang) => {
    localStorage.setItem(STORAGE_KEY, next)
    setLangState(next)
  }, [])

  const t = useCallback(
    (key: TranslationKey, vars?: Vars) => {
      const template = DICTS[lang][key] ?? en[key]
      return vars ? template.replace(/\{(\w+)\}/g, (_, name: string) => String(vars[name] ?? `{${name}}`)) : template
    },
    [lang],
  )

  const value = useMemo(() => ({ lang, setLang, t }), [lang, setLang, t])
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}

export function useI18n() {
  const ctx = useContext(LanguageContext)
  if (!ctx) throw new Error("useI18n must be used inside LanguageProvider")
  return ctx
}
