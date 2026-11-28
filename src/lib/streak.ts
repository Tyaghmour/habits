import { db } from '../db/db.ts'
import { addDays, todayKey } from './dates.ts'

/**
 * Consecutive days with a check-in, counting back from today.
 * If today isn't done yet the streak still counts from yesterday (it's not broken until tomorrow).
 */
export async function checkinStreak(): Promise<number> {
  const dates = new Set(await db.checkins.toCollection().primaryKeys())
  let day = todayKey()
  if (!dates.has(day)) day = addDays(day, -1)
  let streak = 0
  while (dates.has(day)) {
    streak++
    day = addDays(day, -1)
  }
  return streak
}
