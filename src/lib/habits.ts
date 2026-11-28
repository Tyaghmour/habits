import { db, type DateKey, type Habit } from '../db/db.ts'
import { addDays } from './dates.ts'
import { isScheduled } from './stats.ts'

export const TIMES_OF_DAY: { id: Habit['timeOfDay']; label: string }[] = [
  { id: 'morning', label: 'Morning' },
  { id: 'afternoon', label: 'Afternoon' },
  { id: 'evening', label: 'Evening' },
  { id: 'any', label: 'Any time' },
]

/** Display order Monday-first; values are JS getDay() numbers (0 = Sunday). */
export const WEEKDAYS = [
  { day: 1, short: 'M' },
  { day: 2, short: 'T' },
  { day: 3, short: 'W' },
  { day: 4, short: 'T' },
  { day: 5, short: 'F' },
  { day: 6, short: 'S' },
  { day: 0, short: 'S' },
]

/**
 * Consecutive completed *active* days, counting back from today.
 * Rest days are skipped (don't break the streak); an unfinished today doesn't break it either.
 */
export function habitStreak(h: Habit, doneDates: Set<DateKey>, today: DateKey): number {
  if (!h.activeDays.length) return 0
  let d = today
  if (isScheduled(h, d) && !doneDates.has(d)) d = addDays(d, -1)
  let streak = 0
  for (let guard = 0; guard < 3650; guard++) {
    if (h.since && d < h.since) break
    if (isScheduled(h, d)) {
      if (!doneDates.has(d)) break
      streak++
    }
    d = addDays(d, -1)
  }
  return streak
}

export async function toggleHabit(date: DateKey, habitId: number) {
  const log = await db.habitLogs.get([date, habitId])
  await db.habitLogs.put({ date, habitId, done: !log?.done })
}
