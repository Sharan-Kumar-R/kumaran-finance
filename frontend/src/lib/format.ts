import { format, parseISO } from "date-fns"
import { ta as taLocale } from "date-fns/locale"

import type { Lang } from "@/i18n/LanguageProvider"

const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 })

export const money = (value: number) => inr.format(Math.round(value))

const localeFor = (lang: Lang) => (lang === "ta" ? { locale: taLocale } : undefined)

export const fmtDate = (iso: string | null | undefined, pattern: string, lang: Lang = "en") =>
  iso ? format(parseISO(iso), pattern, localeFor(lang)) : "—"

export const shortDate = (iso: string | null | undefined, lang: Lang = "en") => fmtDate(iso, "d MMM yyyy", lang)

export const monthLabel = (iso: string, lang: Lang = "en") => fmtDate(iso, "MMM yyyy", lang)

export const monthShort = (date: Date, lang: Lang = "en") => format(date, "MMM", localeFor(lang))

export const todayIso = () => format(new Date(), "yyyy-MM-dd")

export const round2 = (n: number) => Math.round(n * 100) / 100
