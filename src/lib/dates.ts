import type { DateKey } from '../db/db.ts'

/** Local calendar date as "YYYY-MM-DD". (toISOString() would use UTC and shift late evenings.) */
export function toDateKey(d: Date): DateKey {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

/** Parse a DateKey back into a local Date at midnight. */
export function fromDateKey(key: DateKey): Date {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function addDays(key: DateKey, n: number): DateKey {
  const d = fromDateKey(key)
  d.setDate(d.getDate() + n)
  return toDateKey(d)
}

export const todayKey = (): DateKey => toDateKey(new Date())
export const yesterdayKey = (): DateKey => addDays(todayKey(), -1)

/** "Friday 28 November" */
export function formatLong(key: DateKey): string {
  return fromDateKey(key).toLocaleDateString(undefined, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })
}
