import type { MonthRow, MonthState } from "@/lib/types"

export interface MonthBucket {
  key: string
  due: number
  paid: number
  count: number
  lastDue: string
  state: MonthState
}

export function bucketByMonth(rows: MonthRow[], todayIso: string): Map<string, MonthBucket> {
  const map = new Map<string, MonthBucket>()
  for (const row of rows) {
    const key = row.period_start.slice(0, 7)
    const b = map.get(key) ?? { key, due: 0, paid: 0, count: 0, lastDue: row.due_date, state: "paid" as MonthState }
    b.due += row.interest_due
    b.paid += row.interest_paid
    b.count += 1
    if (row.due_date > b.lastDue) b.lastDue = row.due_date
    map.set(key, b)
  }
  for (const b of map.values()) {
    const items = rows.filter((r) => r.period_start.startsWith(b.key))
    const dueItems = items.filter((r) => r.due_date <= todayIso)
    if (items.every((r) => r.state === "paid")) b.state = "paid"
    else if (dueItems.length === 0) b.state = b.paid > 0.005 ? "partial" : "upcoming"
    else if (dueItems.every((r) => r.state === "pending")) b.state = "pending"
    else if (dueItems.some((r) => r.state !== "paid")) b.state = "partial"
    else b.state = "upcoming"
  }
  return map
}
