import { useEffect, useState } from 'react'
import { db, type DateKey, type Session, type SessionKind } from '../db/db.ts'
import { addDays, fromDateKey } from './dates.ts'

const isRunning = (s: Session) => s.end === undefined

export function runningSession(): Promise<Session | undefined> {
  return db.sessions.filter(isRunning).first()
}

async function finish(s: Session) {
  const end = Date.now()
  await db.sessions.update(s.id!, { end, minutes: Math.max(1, Math.round((end - s.start) / 60000)) })
}

/**
 * Start a study/project timer. The session row is saved immediately with only a start
 * time, so closing the app (or the phone killing it) never loses the session.
 * Only one timer runs at a time: starting a new one stops the old one.
 */
export async function startTimer(kind: 'study' | 'project', target?: string) {
  await db.transaction('rw', db.sessions, async () => {
    for (const s of await db.sessions.filter(isRunning).toArray()) await finish(s)
    await db.sessions.add({ kind, target, start: Date.now() })
  })
}

export async function stopTimer(id: number) {
  const s = await db.sessions.get(id)
  if (s && isRunning(s)) await finish(s)
}

/** One-tap log of a finished activity (walk / calisthenics) ending now. */
export async function logActivity(kind: 'walk' | 'calisthenics', minutes: number) {
  const end = Date.now()
  await db.sessions.add({ kind, start: end - minutes * 60000, end, minutes })
}

/** Sessions that started on a given day, oldest first. */
export function sessionsOn(date: DateKey, kind?: SessionKind): Promise<Session[]> {
  const from = fromDateKey(date).getTime()
  const to = fromDateKey(addDays(date, 1)).getTime()
  return db.sessions
    .where('start')
    .between(from, to)
    .filter((s) => !kind || s.kind === kind)
    .toArray()
}

/** 0:42:05 style elapsed time. */
export function formatElapsed(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(total / 3600)
  const m = String(Math.floor((total % 3600) / 60)).padStart(2, '0')
  const s = String(total % 60).padStart(2, '0')
  return `${h}:${m}:${s}`
}

export function formatMinutes(min: number): string {
  if (min < 60) return `${min} min`
  const h = Math.floor(min / 60)
  const m = min % 60
  return m ? `${h} h ${m} min` : `${h} h`
}

/** Current time that re-renders every `ms` while `active` (for live timers). */
export function useNow(ms = 1000, active = true): number {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    if (!active) return
    setNow(Date.now())
    const id = setInterval(() => setNow(Date.now()), ms)
    return () => clearInterval(id)
  }, [ms, active])
  return now
}
