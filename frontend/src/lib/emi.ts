import { differenceInCalendarDays, parseISO, subMonths } from "date-fns"

export function standardEmi(principal: number, annualRate: number, months: number) {
  if (!principal || !months) return 0
  const r = annualRate / 12 / 100
  if (r === 0) return principal / months
  const f = (1 + r) ** months
  return (principal * r * f) / (f - 1)
}

export function capitalisedInterest(principal: number, annualRate: number, disbursedOn: string, emiStart: string) {
  if (!disbursedOn || !emiStart) return 0
  const days = differenceInCalendarDays(subMonths(parseISO(emiStart), 1), parseISO(disbursedOn))
  return days > 0 ? (principal * annualRate * days) / 100 / 365 : 0
}
