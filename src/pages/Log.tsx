import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import Page from '../components/Page.tsx'
import { Button, Card, CardTitle, Chip, ICONS, IconButton } from '../components/ui.tsx'
import { db, type Session } from '../db/db.ts'
import { todayKey } from '../lib/dates.ts'
import {
  formatElapsed,
  formatMinutes,
  logActivity,
  runningSession,
  sessionsOn,
  startTimer,
  stopTimer,
  useNow,
} from '../lib/sessions.ts'
import { useSetting } from '../lib/settings.ts'
import { fmt1, sevenDayAverage } from '../lib/stats.ts'
import { WEIGHT_UNIT, kgToLb, lbToKg } from '../lib/units.ts'

export type LogSection = 'weight' | 'study' | 'project' | 'activity'

/** `section` scrolls to that card (used by the quick-log buttons on Home). */
export default function Log({ section }: { section?: LogSection }) {
  useEffect(() => {
    if (section) document.getElementById(`log-${section}`)?.scrollIntoView({ behavior: 'smooth' })
  }, [section])

  return (
    <Page title="Log">
      <div className="flex flex-col gap-4">
        <WeightCard />
        <TimerCard kind="study" title="Study timer" color="var(--color-school)" />
        <TimerCard kind="project" title="Project timer" color="var(--color-projects)" />
        <ActivityCard />
      </div>
    </Page>
  )
}

// ---------------- Weight ----------------

function WeightCard() {
  const today = todayKey()
  const weights = useLiveQuery(() => db.weights.orderBy('date').toArray(), [])
  // Everything on this card is in lbs; the database stores kg (see lib/units.ts).
  const [lb, setLb] = useState<number | null>(null)
  const [saved, setSaved] = useState(false)

  const todays = weights?.find((w) => w.date === today)
  const latest = weights?.at(-1)
  // Start the input at today's value, or the last weight you logged.
  const startKg = todays?.kg ?? latest?.kg
  const value = lb ?? (startKg !== undefined ? kgToLb(startKg) : 160)
  const avgKg = weights ? sevenDayAverage(weights, today) : null

  const nudge = (d: number) => {
    setLb(Math.round((value + d) * 10) / 10)
    setSaved(false)
  }
  const save = async () => {
    await db.weights.put({ date: today, kg: lbToKg(value) })
    setSaved(true)
  }

  return (
    <Card id="log-weight">
      <CardTitle
        color="var(--color-fitness)"
        right={
          <span className="text-sm text-muted">
            7-day avg {avgKg === null ? '—' : fmt1(kgToLb(avgKg))} {WEIGHT_UNIT}
          </span>
        }
      >
        Weight
      </CardTitle>
      <div className="flex items-center gap-2">
        <button type="button" className="h-12 w-12 rounded-full bg-surface-2 text-xl active:scale-95" onClick={() => nudge(-0.2)} aria-label="Minus 0.2 lbs">
          −
        </button>
        <input
          type="number"
          inputMode="decimal"
          step="0.1"
          value={value}
          onChange={(e) => {
            setLb(e.target.value === '' ? 0 : Number(e.target.value))
            setSaved(false)
          }}
          className="min-h-12 w-full min-w-0 flex-1 rounded-xl border border-border bg-surface-2 text-center text-2xl font-bold tabular-nums outline-none focus:border-muted"
          aria-label="Weight in lbs"
          onFocus={(e) => e.target.select()} // typing replaces the old number
        />
        <button type="button" className="h-12 w-12 rounded-full bg-surface-2 text-xl active:scale-95" onClick={() => nudge(0.2)} aria-label="Plus 0.2 lbs">
          +
        </button>
      </div>
      <Button className="mt-3 w-full" onClick={save} style={{ background: 'var(--color-fitness)' }}>
        {saved ? 'Saved ✓' : todays ? 'Update today' : 'Save'}
      </Button>
      {todays && !saved && (
        <p className="mt-2 text-center text-sm text-muted">
          Today: {kgToLb(todays.kg)} {WEIGHT_UNIT}
        </p>
      )}
    </Card>
  )
}

// ---------------- Study / project timers ----------------

function TimerCard({ kind, title, color }: { kind: 'study' | 'project'; title: string; color: string }) {
  const targets = useSetting(kind === 'study' ? 'courses' : 'projects')
  const running = useLiveQuery(runningSession)
  const today = useLiveQuery(() => sessionsOn(todayKey(), kind), [kind])
  const [target, setTarget] = useState<string | undefined>()
  const mine = running?.kind === kind ? running : undefined
  const now = useNow(1000, !!mine)

  const selected = target ?? targets[0]
  const finished = today?.filter((s) => s.end !== undefined) ?? []
  const totalMin = finished.reduce((a, s) => a + (s.minutes ?? 0), 0)

  return (
    <Card id={`log-${kind}`}>
      <CardTitle color={color} right={<span className="text-sm text-muted">Today {formatMinutes(totalMin)}</span>}>
        {title}
      </CardTitle>
      {mine ? (
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted">{mine.target ?? 'Running'}</p>
            <p className="text-3xl font-bold tabular-nums">{formatElapsed(now - mine.start)}</p>
          </div>
          <Button onClick={() => stopTimer(mine.id!)}>Stop</Button>
        </div>
      ) : (
        <>
          {targets.length > 0 ? (
            <div className="mb-3 flex flex-wrap gap-2">
              {targets.map((t) => (
                <Chip key={t} active={t === selected} color={color} onClick={() => setTarget(t)}>
                  {t}
                </Chip>
              ))}
            </div>
          ) : (
            <p className="mb-3 text-sm text-muted">
              Add {kind === 'study' ? 'courses' : 'projects'} in Settings to tag your time.
            </p>
          )}
          <Button className="w-full" style={{ background: color }} onClick={() => startTimer(kind, selected)}>
            Start{selected ? ` · ${selected}` : ''}
          </Button>
          {running && (
            <p className="mt-2 text-center text-xs text-muted">Starting this stops the other running timer.</p>
          )}
        </>
      )}
      <SessionList sessions={finished} />
    </Card>
  )
}

// ---------------- Walk / calisthenics ----------------

function ActivityCard() {
  const today = useLiveQuery(() => sessionsOn(todayKey()), [])
  const [flash, setFlash] = useState<string | null>(null)
  const done = today?.filter((s) => s.kind === 'walk' || s.kind === 'calisthenics') ?? []

  const log = async (kind: 'walk' | 'calisthenics', minutes: number) => {
    await logActivity(kind, minutes)
    setFlash(`${kind === 'walk' ? 'Walk' : 'Calisthenics'} · ${minutes} min logged`)
    setTimeout(() => setFlash(null), 2000)
  }

  return (
    <Card id="log-activity">
      <CardTitle color="var(--color-fitness)">Workout &amp; walk</CardTitle>
      <p className="mb-2 text-sm text-muted">Walk</p>
      <div className="mb-4 flex flex-wrap gap-2">
        {[15, 30, 45, 60].map((m) => (
          <Chip key={m} onClick={() => log('walk', m)}>
            {m} min
          </Chip>
        ))}
      </div>
      <p className="mb-2 text-sm text-muted">Calisthenics</p>
      <div className="flex flex-wrap gap-2">
        {[20, 30, 45, 60].map((m) => (
          <Chip key={m} onClick={() => log('calisthenics', m)}>
            {m} min
          </Chip>
        ))}
      </div>
      <p className="mt-3 text-xs text-muted">Gym lifts come from Hevy (import in Settings).</p>
      {flash && <p className="mt-3 rounded-xl bg-fitness/15 px-4 py-2 text-sm text-fitness">{flash}</p>}
      <SessionList sessions={done} showKind />
    </Card>
  )
}

function SessionList({ sessions, showKind }: { sessions: Session[]; showKind?: boolean }) {
  if (!sessions.length) return null
  return (
    <ul className="mt-4 divide-y divide-border border-t border-border">
      {sessions.map((s) => (
        <li key={s.id} className="flex items-center justify-between gap-2 py-1 text-sm">
          <span className="text-muted">
            {new Date(s.start).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </span>
          <span className="flex-1 truncate capitalize">{showKind ? s.kind : (s.target ?? '')}</span>
          <span className="tabular-nums">{formatMinutes(s.minutes ?? 0)}</span>
          <IconButton
            label="Delete"
            path={ICONS.trash}
            onClick={() => confirm('Delete this entry?') && db.sessions.delete(s.id!)}
          />
        </li>
      ))}
    </ul>
  )
}
