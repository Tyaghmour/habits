import { db, type DateKey, type SessionKind } from '../db/db.ts'
import { addDays, fromDateKey } from '../lib/dates.ts'

/** Sum of timed sessions of one kind on a given day, rounded to the nearest half hour. */
async function hoursFromSessions(date: DateKey, kind: SessionKind): Promise<number> {
  const from = fromDateKey(date).getTime()
  const to = fromDateKey(addDays(date, 1)).getTime()
  const sessions = await db.sessions.where('start').between(from, to).toArray()
  const minutes = sessions
    .filter((s) => s.kind === kind)
    .reduce((sum, s) => sum + (s.minutes ?? 0), 0)
  return Math.round((minutes / 60) * 2) / 2
}

/** Starting values for stepper questions, so most days need only a tap on Next. */
export async function stepperDefaults(date: DateKey): Promise<Record<string, number>> {
  const last = await db.checkins.where('date').below(date).last()
  return {
    sleepHours: Number(last?.answers.sleepHours ?? 8),
    studyHours: await hoursFromSessions(date, 'study'),
    projectHours: await hoursFromSessions(date, 'project'),
  }
}
