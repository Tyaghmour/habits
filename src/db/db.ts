import Dexie, { type EntityTable, type Table } from 'dexie'

// ---------- Types: one interface per table (see CLAUDE.md "Data model") ----------

/** A date as a local calendar day, e.g. "2026-11-28". */
export type DateKey = string

export type Pillar = 'school' | 'fitness' | 'projects' | 'sleep' | 'habits'

export interface Checkin {
  date: DateKey
  answers: Record<string, string | number>
  win?: string
  improve?: string
  createdAt: number
}

export type QuestionType = 'scale' | 'choice' | 'number' | 'text'

export interface Question {
  id: string
  label: string
  type: QuestionType
  group: string
  hint?: string // small text under the question, e.g. "Lower is better"
  options?: string[] // for 'choice'
  step?: number // for 'number' (stepper)
  min?: number
  max?: number
  unit?: string
  order: number
  active: boolean
}

export interface Weight {
  date: DateKey
  kg: number
}

export type SessionKind = 'study' | 'project' | 'walk' | 'calisthenics'

export interface Session {
  id?: number
  kind: SessionKind
  target?: string // course or project name
  start: number // epoch ms, saved first so closing the app never loses a session
  end?: number
  minutes?: number
  note?: string
}

export interface WorkoutSet {
  kg: number
  reps: number
}

export interface Workout {
  id: string // Hevy title + start time
  date: DateKey
  title: string
  exercises: { name: string; sets: WorkoutSet[] }[]
}

export interface Habit {
  id?: number
  name: string
  timeOfDay: 'morning' | 'afternoon' | 'evening' | 'any'
  activeDays: number[] // 0 = Sunday ... 6 = Saturday
  since?: DateKey // first day the habit counts (for streaks and rates)
  order: number
  archived: boolean
}

export interface HabitLog {
  date: DateKey
  habitId: number
  done: boolean
}

export interface WeeklyGoal {
  pillar: Pillar
  text: string
  target?: number
  hit?: boolean
}

export interface WeeklyReview {
  weekStart: DateKey
  goals: WeeklyGoal[]
  wentWell?: string
  gotInWay?: string
  createdAt: number
}

export interface Setting {
  key: string
  value: unknown
}

// ---------- Database ----------

export const db = new Dexie('habits') as Dexie & {
  checkins: EntityTable<Checkin, 'date'>
  questions: EntityTable<Question, 'id'>
  weights: EntityTable<Weight, 'date'>
  sessions: EntityTable<Session, 'id'>
  workouts: EntityTable<Workout, 'id'>
  habits: EntityTable<Habit, 'id'>
  habitLogs: Table<HabitLog, [DateKey, number]>
  weeklyReviews: EntityTable<WeeklyReview, 'weekStart'>
  settings: EntityTable<Setting, 'key'>
}

// Schema strings: first field is the primary key, the rest are indexes.
// "++id" = auto-increment, "[a+b]" = compound key/index.
// Only indexed fields are listed; other fields are still stored.
db.version(1).stores({
  checkins: 'date',
  questions: 'id, order',
  weights: 'date',
  sessions: '++id, kind, start, end',
  workouts: 'id, date',
  habits: '++id, order, archived',
  habitLogs: '[date+habitId], date, habitId',
  weeklyReviews: 'weekStart',
  settings: 'key',
})

/** Ask the browser not to evict our data under storage pressure. */
export async function requestPersistentStorage(): Promise<boolean> {
  if (!navigator.storage?.persist) return false
  if (await navigator.storage.persisted()) return true
  return navigator.storage.persist()
}
