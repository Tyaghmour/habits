import Papa from 'papaparse'
import { db, type Workout } from '../db/db.ts'
import { toDateKey } from './dates.ts'

/** The columns we use from Hevy's "Export workouts" CSV. */
interface HevyRow {
  title?: string
  start_time?: string
  exercise_title?: string
  weight_kg?: string
  weight_lbs?: string
  reps?: string
}

const MONTHS: Record<string, number> = {
  jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11,
}

/** Hevy writes dates like "15 Jan 2026, 18:02". Falls back to the browser parser for ISO dates. */
export function parseHevyDate(s: string): Date | null {
  const m = s.trim().match(/^(\d{1,2}) ([A-Za-z]{3})[A-Za-z]* (\d{4}),? (\d{1,2}):(\d{2})/)
  if (m) {
    const month = MONTHS[m[2].toLowerCase()]
    if (month !== undefined) return new Date(Number(m[3]), month, Number(m[1]), Number(m[4]), Number(m[5]))
  }
  const d = new Date(s)
  return Number.isNaN(d.getTime()) ? null : d
}

export interface HevyResult {
  added: number
  skipped: number // already imported
  badRows: number
}

/** Import a Hevy CSV. Each row is one set; rows are grouped into workouts by title + start time. */
export async function importHevyCsv(file: File): Promise<HevyResult> {
  const { data } = Papa.parse<HevyRow>(await file.text(), { header: true, skipEmptyLines: true })
  if (!data.length || !('exercise_title' in data[0])) {
    throw new Error("That doesn't look like a Hevy workout export.")
  }

  const byId = new Map<string, Workout>()
  let badRows = 0
  for (const r of data) {
    if (!r.title || !r.start_time || !r.exercise_title) {
      badRows++
      continue
    }
    const id = `${r.title} | ${r.start_time}`
    let w = byId.get(id)
    if (!w) {
      const date = parseHevyDate(r.start_time)
      if (!date) {
        badRows++
        continue
      }
      w = { id, date: toDateKey(date), title: r.title, exercises: [] }
      byId.set(id, w)
    }
    // Rows for one exercise are consecutive; start a new block when the name changes.
    let ex = w.exercises.at(-1)
    if (!ex || ex.name !== r.exercise_title) {
      ex = { name: r.exercise_title, sets: [] }
      w.exercises.push(ex)
    }
    const kg = r.weight_kg ? Number(r.weight_kg) : r.weight_lbs ? Number(r.weight_lbs) * 0.45359237 : 0
    ex.sets.push({ kg: Math.round((kg || 0) * 10) / 10, reps: Number(r.reps) || 0 })
  }

  const workouts = [...byId.values()]
  const existing = await db.workouts.bulkGet(workouts.map((w) => w.id))
  const fresh = workouts.filter((_, i) => !existing[i])
  await db.workouts.bulkAdd(fresh)
  return { added: fresh.length, skipped: workouts.length - fresh.length, badRows }
}
