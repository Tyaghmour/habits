import { db, type DateKey, type Habit, type Weight } from '../db/db.ts'
import { addDays, fromDateKey, toDateKey, todayKey } from './dates.ts'

/** Every date from `from` to `to`, inclusive. */
export function datesBetween(from: DateKey, to: DateKey): DateKey[] {
  const out: DateKey[] = []
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(d)
  return out
}

/** Monday of the week containing `date`. */
export function startOfWeek(date: DateKey): DateKey {
  const dow = fromDateKey(date).getDay() // 0 = Sunday
  return addDays(date, -((dow + 6) % 7))
}

export function isScheduled(h: Habit, date: DateKey): boolean {
  return !h.archived && (!h.since || date >= h.since) && h.activeDays.includes(fromDateKey(date).getDay())
}

export const average = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null)
const num = (v: unknown) => (typeof v === 'number' ? v : undefined)

export interface PeriodStats {
  days: number
  checkins: number
  avgDay: number | null
  studyHours: number
  projectHours: number
  workoutDays: number
  walkDays: number
  avgSleep: number | null
  habitsDone: number
  habitsScheduled: number
  habitRate: number | null // 0..1
}

/**
 * Totals for a date range (future days are ignored).
 * Hours come from the check-in answer when there is one (the user may have corrected it),
 * otherwise from the timers.
 */
export async function periodStats(from: DateKey, to: DateKey): Promise<PeriodStats> {
  const today = todayKey()
  const last = to > today ? today : to
  const days = datesBetween(from, last)
  const [checkins, sessions, workouts, habits, logs] = await Promise.all([
    db.checkins.where('date').between(from, last, true, true).toArray(),
    db.sessions
      .where('start')
      .between(fromDateKey(from).getTime(), fromDateKey(addDays(last, 1)).getTime())
      .toArray(),
    db.workouts.where('date').between(from, last, true, true).toArray(),
    db.habits.toArray(),
    db.habitLogs.where('date').between(from, last, true, true).toArray(),
  ])

  const checkinByDate = new Map(checkins.map((c) => [c.date, c]))
  const sessionDay = new Map(sessions.map((s) => [s, toDateKey(new Date(s.start))]))
  const sessionsOf = (date: DateKey, kind: string) =>
    sessions.filter((s) => s.kind === kind && sessionDay.get(s) === date)
  const hoursOf = (date: DateKey, kind: string) =>
    sessionsOf(date, kind).reduce((a, s) => a + (s.minutes ?? 0), 0) / 60
  const done = new Set(logs.filter((l) => l.done).map((l) => `${l.date}|${l.habitId}`))

  let studyHours = 0
  let projectHours = 0
  let workoutDays = 0
  let walkDays = 0
  let habitsScheduled = 0
  let habitsDone = 0
  for (const d of days) {
    const c = checkinByDate.get(d)
    studyHours += num(c?.answers.studyHours) ?? hoursOf(d, 'study')
    projectHours += num(c?.answers.projectHours) ?? hoursOf(d, 'project')
    const trained =
      workouts.some((w) => w.date === d) ||
      sessionsOf(d, 'calisthenics').length > 0 ||
      (c?.answers.trained !== undefined && c.answers.trained !== 'rest')
    if (trained) workoutDays++
    if (c?.answers.walk === 'yes' || sessionsOf(d, 'walk').length > 0) walkDays++
    for (const h of habits) {
      if (!isScheduled(h, d)) continue
      habitsScheduled++
      if (done.has(`${d}|${h.id}`)) habitsDone++
    }
  }

  return {
    days: days.length,
    checkins: checkins.length,
    avgDay: average(checkins.map((c) => num(c.answers.day)).filter((v) => v !== undefined)),
    studyHours,
    projectHours,
    workoutDays,
    walkDays,
    avgSleep: average(checkins.map((c) => num(c.answers.sleepHours)).filter((v) => v !== undefined)),
    habitsDone,
    habitsScheduled,
    habitRate: habitsScheduled ? habitsDone / habitsScheduled : null,
  }
}

/** Average of the weights logged in the 7 days ending on `date` (null if none). */
export function sevenDayAverage(weights: Weight[], date: DateKey): number | null {
  const from = addDays(date, -6)
  return average(weights.filter((w) => w.date >= from && w.date <= date).map((w) => w.kg))
}

/** Round to one decimal for display; "—" for missing. */
export const fmt1 = (v: number | null | undefined) =>
  v === null || v === undefined ? '—' : String(Math.round(v * 10) / 10)
