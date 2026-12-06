import { format, isValid, parseISO } from "date-fns"
import { CalendarDays, X } from "lucide-react"
import { useState } from "react"
import { enIN, ta } from "react-day-picker/locale"

import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { useI18n } from "@/i18n/LanguageProvider"
import { fmtDate } from "@/lib/format"
import { cn } from "@/lib/utils"

interface DateFieldProps {
  id: string
  value: string
  onChange: (iso: string) => void
  min?: string
  clearable?: boolean
  placeholder?: string
}

const toDate = (iso: string) => {
  const d = iso ? parseISO(iso) : undefined
  return d && isValid(d) ? d : undefined
}

const START = new Date(2000, 0, 1)

export function DateField({ id, value, onChange, min, clearable = false, placeholder }: DateFieldProps) {
  const { lang, t } = useI18n()
  const [open, setOpen] = useState(false)
  const selected = toDate(value)
  const minDate = min ? toDate(min) : undefined
  const end = new Date(new Date().getFullYear() + 40, 11, 31)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <div className="relative">
        <PopoverTrigger asChild>
          <Button
            id={id}
            type="button"
            variant="outline"
            className={cn("h-11 w-full justify-start border-input bg-card px-3 text-left text-base font-normal hover:bg-muted md:text-sm", !selected && "text-muted-foreground")}
          >
            <CalendarDays className="text-muted-foreground" data-icon="inline-start" />
            {selected ? fmtDate(value, "d MMMM yyyy", lang) : (placeholder ?? t("pickDate"))}
          </Button>
        </PopoverTrigger>
        {clearable && selected && (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={t("clearDate")}
            className="absolute top-1/2 right-1.5 -translate-y-1/2 text-muted-foreground"
            onClick={() => onChange("")}
          >
            <X />
          </Button>
        )}
      </div>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          locale={lang === "ta" ? ta : enIN}
          captionLayout="dropdown"
          selected={selected}
          defaultMonth={selected ?? minDate}
          startMonth={START}
          endMonth={end}
          disabled={minDate ? { before: minDate } : undefined}
          onSelect={(d) => {
            if (!d) return
            onChange(format(d, "yyyy-MM-dd"))
            setOpen(false)
          }}
          className="rounded-lg [--cell-size:--spacing(10)]"
        />
        <div className="flex justify-between gap-2 border-t p-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              onChange(format(new Date(), "yyyy-MM-dd"))
              setOpen(false)
            }}
          >
            {t("today")}
          </Button>
          {clearable && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                onChange("")
                setOpen(false)
              }}
            >
              {t("clearDate")}
            </Button>
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}
