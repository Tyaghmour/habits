import { db, type DateKey } from '../db/db.ts'
import { addDays, fromDateKey, todayKey } from '../lib/dates.ts'
import { startOfWeek } from '../lib/stats.ts'

/**
 * Which week (Monday date) is due for review today, if any.
 * Sunday: review the week ending today. Monday: catch up on last week if you missed it.
 */
export async function reviewDue(): Promise<DateKey | null> {
  const today = todayKey()
  const dow = fromDateKey(today).getDay()
  let week: DateKey | null = null
  if (dow === 0) week = startOfWeek(today)
  else if (dow === 1) week = startOfWeek(addDays(today, -1))
  if (!week) return null
  return (await db.weeklyReviews.get(week)) ? null : week
}

/** Goals that apply to the current week were set in last week's review. */
export function currentGoalsWeek(today = todayKey()): DateKey {
  return addDays(startOfWeek(today), -7)
}
