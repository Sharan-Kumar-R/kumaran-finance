import { format, parseISO } from "date-fns"
import { jsPDF } from "jspdf"
import autoTable, { type RowInput } from "jspdf-autotable"

import { en, type TranslationKey } from "@/i18n/en"
import { ta } from "@/i18n/ta"
import type { Lang } from "@/i18n/LanguageProvider"
import { renderCanvasPdf } from "@/lib/pdfCanvas"

export type PdfCell = string | number | null | undefined

export interface PdfSection {
  title?: string
  summary?: [string, PdfCell][]
  head?: string[]
  body?: PdfCell[][]
  foot?: PdfCell[]
  numericColumns?: number[]
}

interface PdfOptions {
  filename: string
  title: string
  subtitle?: string
  landscape?: boolean
  sections: PdfSection[]
  lang?: Lang
}

const BRAND: [number, number, number] = [15, 110, 105]
const inr = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 })

export const pdfMoney = (n: number) => `Rs. ${inr.format(Math.round(n))}`
export const pdfDate = (iso: string | null | undefined) => (iso ? format(parseISO(iso), "dd/MM/yyyy") : "-")
export const tEn = (key: TranslationKey, vars?: Record<string, string | number>) =>
  (vars ? en[key].replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? "")) : en[key]).replace(/₹/g, "Rs.")

const fill = (template: string, vars?: Record<string, string | number>) =>
  vars ? template.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? "")) : template

export function pdfText(lang: Lang) {
  if (lang === "en") return { tx: tEn, money: pdfMoney, date: pdfDate }
  return {
    tx: (key: TranslationKey, vars?: Record<string, string | number>) => fill(ta[key], vars),
    money: (n: number) => `₹${inr.format(Math.round(n))}`,
    date: pdfDate,
  }
}

const cell = (v: PdfCell) => (v === null || v === undefined || v === "" ? "-" : String(v).replace(/₹/g, "Rs."))

export async function downloadPdf({ filename, title, subtitle, landscape = false, sections, lang = "en" }: PdfOptions) {
  const file = `${filename}-${format(new Date(), "yyyy-MM-dd")}.pdf`
  if (lang !== "en") {
    const { tx } = pdfText(lang)
    await renderCanvasPdf({
      filename: file,
      appName: tx("appName"),
      generated: tx("pdfGenerated", { d: format(new Date(), "dd/MM/yyyy, hh:mm a") }),
      pageLabel: (i, n) => tx("pdfPage", { i, n }),
      title,
      subtitle,
      landscape,
      sections,
    })
    return
  }
  const doc = new jsPDF({ orientation: landscape ? "landscape" : "portrait", unit: "pt", format: "a4" })
  const width = doc.internal.pageSize.getWidth()
  const margin = 36

  doc.setFillColor(...BRAND)
  doc.rect(0, 0, width, 54, "F")
  doc.setTextColor(255, 255, 255)
  doc.setFont("helvetica", "bold")
  doc.setFontSize(15)
  doc.text(tEn("appName"), margin, 33)
  doc.setFont("helvetica", "normal")
  doc.setFontSize(9)
  doc.text(tEn("pdfGenerated", { d: format(new Date(), "dd/MM/yyyy, hh:mm a") }), width - margin, 33, { align: "right" })

  doc.setTextColor(20, 30, 40)
  doc.setFont("helvetica", "bold")
  doc.setFontSize(14)
  doc.text(title, margin, 82)
  let y = 88
  if (subtitle) {
    doc.setFont("helvetica", "normal")
    doc.setFontSize(9.5)
    doc.setTextColor(90, 100, 110)
    doc.text(subtitle, margin, 98)
    y = 104
  }

  for (const section of sections) {
    y += 14
    if (section.title) {
      doc.setFont("helvetica", "bold")
      doc.setFontSize(11)
      doc.setTextColor(...BRAND)
      doc.text(section.title, margin, y + 4)
      y += 10
    }
    if (section.summary) {
      autoTable(doc, {
        startY: y,
        margin: { left: margin, right: margin },
        body: section.summary.map(([k, v]) => [k, cell(v)]) as RowInput[],
        theme: "plain",
        styles: { fontSize: 9.5, cellPadding: 3 },
        columnStyles: { 0: { textColor: [90, 100, 110], cellWidth: 150 }, 1: { fontStyle: "bold" } },
      })
      y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY
    }
    if (section.head && section.body) {
      const numeric = Object.fromEntries((section.numericColumns ?? []).map((i) => [i, { halign: "right" as const }]))
      autoTable(doc, {
        startY: y + 4,
        margin: { left: margin, right: margin, bottom: 36 },
        head: [section.head],
        body: section.body.map((r) => r.map(cell)) as RowInput[],
        foot: section.foot ? [section.foot.map((v) => (v === "" ? "" : cell(v)))] : undefined,
        showFoot: "lastPage",
        theme: "striped",
        styles: { fontSize: 8.5, cellPadding: 4, lineColor: [225, 232, 235] },
        headStyles: { fillColor: BRAND, textColor: 255, fontStyle: "bold" },
        footStyles: { fillColor: [232, 240, 240], textColor: [20, 30, 40], fontStyle: "bold" },
        alternateRowStyles: { fillColor: [246, 249, 249] },
        columnStyles: numeric,
        didParseCell: (data) => {
          if ((data.section === "head" || data.section === "foot") && section.numericColumns?.includes(data.column.index)) {
            data.cell.styles.halign = "right"
          }
        },
      })
      y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY
    }
  }

  const pages = doc.getNumberOfPages()
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i)
    doc.setFont("helvetica", "normal")
    doc.setFontSize(8)
    doc.setTextColor(140, 150, 155)
    doc.text(tEn("pdfPage", { i, n: pages }), width - margin, doc.internal.pageSize.getHeight() - 16, { align: "right" })
  }

  doc.save(file)
}
