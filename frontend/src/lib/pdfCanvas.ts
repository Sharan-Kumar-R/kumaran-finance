import { jsPDF } from "jspdf"

import type { PdfCell, PdfSection } from "@/lib/exportPdf"

type RGB = [number, number, number]

interface CanvasPdfOptions {
  filename: string
  appName: string
  generated: string
  pageLabel: (page: number, total: number) => string
  title: string
  subtitle?: string
  landscape?: boolean
  sections: PdfSection[]
}

const SCALE = 2
const MARGIN = 36
const BOTTOM = 40
const BRAND: RGB = [17, 17, 17]
const INK: RGB = [20, 30, 40]
const MUTED: RGB = [90, 100, 110]
const RULE: RGB = [229, 229, 229]
const STRIPE: RGB = [247, 247, 247]
const FOOT: RGB = [236, 236, 236]
const FONT = `"Noto Sans Tamil Variable", "Inter Variable", "Noto Sans Tamil", system-ui, sans-serif`

const rgb = ([r, g, b]: RGB) => `rgb(${r},${g},${b})`
const text = (v: PdfCell) => (v === null || v === undefined || v === "" ? "-" : String(v))

class PageCanvas {
  readonly canvas: HTMLCanvasElement
  readonly ctx: CanvasRenderingContext2D
  readonly width: number
  readonly height: number

  constructor(width: number, height: number) {
    this.width = width
    this.height = height
    this.canvas = document.createElement("canvas")
    this.canvas.width = Math.round(width * SCALE)
    this.canvas.height = Math.round(height * SCALE)
    this.ctx = this.canvas.getContext("2d")!
    this.ctx.scale(SCALE, SCALE)
    this.ctx.fillStyle = "#fff"
    this.ctx.fillRect(0, 0, width, height)
    this.ctx.textBaseline = "alphabetic"
  }

  font(size: number, weight = 400) {
    this.ctx.font = `${weight} ${size}px ${FONT}`
  }

  measure(value: string, size: number, weight = 400) {
    this.font(size, weight)
    return this.ctx.measureText(value).width
  }

  rect(x: number, y: number, w: number, h: number, color: RGB) {
    this.ctx.fillStyle = rgb(color)
    this.ctx.fillRect(x, y, w, h)
  }

  write(value: string, x: number, y: number, size: number, color: RGB, weight = 400, align: CanvasTextAlign = "left") {
    this.font(size, weight)
    this.ctx.fillStyle = rgb(color)
    this.ctx.textAlign = align
    this.ctx.fillText(value, x, y)
  }
}

function wrap(page: PageCanvas, value: string, maxWidth: number, size: number, weight = 400): string[] {
  const words = value.split(/\s+/)
  const lines: string[] = []
  let line = ""
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word
    if (page.measure(candidate, size, weight) <= maxWidth || !line) line = candidate
    else {
      lines.push(line)
      line = word
    }
  }
  if (line) lines.push(line)
  return lines.length ? lines : [""]
}

export async function renderCanvasPdf(opts: CanvasPdfOptions) {
  await Promise.all([
    document.fonts.load(`400 12px "Noto Sans Tamil Variable"`, "தமிழ்"),
    document.fonts.load(`700 12px "Noto Sans Tamil Variable"`, "தமிழ்"),
    document.fonts.load(`400 12px "Inter Variable"`, "Aa1"),
    document.fonts.load(`700 12px "Inter Variable"`, "Aa1"),
  ]).catch(() => undefined)

  const [W, H] = opts.landscape ? [842, 595] : [595, 842]
  const pages: PageCanvas[] = []
  const contentWidth = W - MARGIN * 2
  let y = 0
  let page = newPage()

  function newPage() {
    const p = new PageCanvas(W, H)
    p.rect(0, 0, W, 54, BRAND)
    p.write(opts.appName, MARGIN, 33, 15, [255, 255, 255], 700)
    p.write(opts.generated, W - MARGIN, 33, 9, [255, 255, 255], 400, "right")
    pages.push(p)
    y = 76
    return p
  }

  function ensure(space: number) {
    if (y + space > H - BOTTOM) {
      page = newPage()
      return true
    }
    return false
  }

  for (const line of wrap(page, opts.title, contentWidth, 14, 700)) {
    page.write(line, MARGIN, y + 6, 14, INK, 700)
    y += 20
  }
  if (opts.subtitle) {
    for (const line of wrap(page, opts.subtitle, contentWidth, 9.5)) {
      page.write(line, MARGIN, y + 4, 9.5, MUTED)
      y += 14
    }
  }

  for (const section of opts.sections) {
    y += 12
    if (section.title) {
      ensure(40)
      page.write(section.title, MARGIN, y + 8, 11, BRAND, 700)
      y += 18
    }

    if (section.summary) {
      const labelWidth = 170
      for (const [label, value] of section.summary) {
        const labelLines = wrap(page, label, labelWidth - 8, 9.5)
        const valueLines = wrap(page, text(value), contentWidth - labelWidth, 9.5, 700)
        const rowH = Math.max(labelLines.length, valueLines.length) * 13 + 6
        ensure(rowH)
        labelLines.forEach((l, i) => page.write(l, MARGIN + 3, y + 13 + i * 13, 9.5, MUTED))
        valueLines.forEach((l, i) => page.write(l, MARGIN + labelWidth, y + 13 + i * 13, 9.5, INK, 700))
        y += rowH
      }
    }

    if (section.head && section.body) {
      const numeric = new Set(section.numericColumns ?? [])
      const size = 8.5
      const pad = 4
      const rows = section.body.map((r) => r.map(text))
      const foot = section.foot?.map((v) => (v === "" ? "" : text(v)))
      const natural = section.head.map((h, c) => {
        const cells = [h, ...rows.map((r) => r[c] ?? ""), ...(foot ? [foot[c] ?? ""] : [])]
        return Math.max(...cells.map((v, i) => page.measure(v, size, i === 0 ? 700 : 400))) + pad * 2
      })
      const total = natural.reduce((a, b) => a + b, 0)
      const widths =
        total <= contentWidth
          ? natural.map((w) => w + (contentWidth - total) / natural.length)
          : (() => {
              const minW = Math.min(46, contentWidth / natural.length)
              const shrinkable = natural.map((w) => Math.max(w - minW, 0))
              const excess = total - contentWidth
              const room = shrinkable.reduce((a, b) => a + b, 0) || 1
              return natural.map((w, i) => w - (shrinkable[i] / room) * excess)
            })()

      const drawRow = (cells: string[], fill: RGB | null, color: RGB, weight: number) => {
        const lines = cells.map((v, c) => wrap(page, v, widths[c] - pad * 2, size, weight))
        const rowH = Math.max(...lines.map((l) => l.length)) * 11 + pad * 2
        return {
          height: rowH,
          draw: () => {
            if (fill) page.rect(MARGIN, y, contentWidth, rowH, fill)
            page.rect(MARGIN, y + rowH - 0.5, contentWidth, 0.5, RULE)
            let x = MARGIN
            lines.forEach((ls, c) => {
              const right = numeric.has(c)
              ls.forEach((l, i) => page.write(l, right ? x + widths[c] - pad : x + pad, y + pad + 8.5 + i * 11, size, color, weight, right ? "right" : "left"))
              x += widths[c]
            })
            y += rowH
          },
        }
      }

      const header = () => drawRow(section.head!, BRAND, [255, 255, 255], 700)
      ensure(header().height + 24)
      header().draw()
      rows.forEach((r, i) => {
        const row = drawRow(r, i % 2 === 1 ? STRIPE : null, INK, 400)
        if (ensure(row.height)) header().draw()
        drawRow(r, i % 2 === 1 ? STRIPE : null, INK, 400).draw()
      })
      if (foot) {
        const row = drawRow(foot, FOOT, INK, 700)
        if (ensure(row.height)) header().draw()
        drawRow(foot, FOOT, INK, 700).draw()
      }
    }
  }

  const doc = new jsPDF({ orientation: opts.landscape ? "landscape" : "portrait", unit: "pt", format: "a4" })
  pages.forEach((p, i) => {
    p.write(opts.pageLabel(i + 1, pages.length), W - MARGIN, H - 16, 8, [140, 150, 155], 400, "right")
    if (i > 0) doc.addPage()
    doc.addImage(p.canvas.toDataURL("image/jpeg", 0.82), "JPEG", 0, 0, W, H, undefined, "FAST")
  })
  doc.save(opts.filename)
}
