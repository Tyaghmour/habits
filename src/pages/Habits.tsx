import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import HabitForm from '../components/HabitForm.tsx'
import Page from '../components/Page.tsx'
import { Button, ICONS, IconButton, Meter } from '../components/ui.tsx'
import { db, type DateKey, type Habit } from '../db/db.ts'
import { addDays, fromDateKey, todayKey } from '../lib/dates.ts'
import { TIMES_OF_DAY, habitStreak, toggleHabit } from '../lib/habits.ts'
import { datesBetween, isScheduled, startOfWeek } from '../lib/stats.ts'

export default function Habits() {
  const today = todayKey()
  const habits = useLiveQuery(() => db.habits.orderBy('order').filter((h) => !h.archived).toArray(), [])
  const logs = useLiveQuery(() => db.habitLogs.filter((l) => l.done).toArray(), [])
  const [editing, setEditing] = useState<Habit | 'new' | null>(null)

  if (!habits || !logs) return <Page title="Habits" />

  // habitId -> set of dates it was done
  const doneDates = new Map<number, Set<DateKey>>()
  for (const l of logs) {
    if (!doneDates.has(l.habitId)) doneDates.set(l.habitId, new Set())
    doneDates.get(l.habitId)!.add(l.date)
  }
  const isDone = (h: Habit, d: DateKey) => doneDates.get(h.id!)?.has(d) ?? false

  const todays = habits.filter((h) => isScheduled(h, today))
  const doneCount = todays.filter((h) => isDone(h, today)).length
  const resting = habits.length - todays.length

  const addButton = (
    <Button variant="secondary" className="min-h-11 px-4 text-sm" onClick={() => setEditing('new')}>
      + Add
    </Button>
  )

  return (
    <Page title="Habits" right={addButton}>
      {habits.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border p-6 text-center">
          <p className="mb-4 text-muted">No habits yet. Add your first one.</p>
          <Button style={{ background: 'var(--color-habits)' }} onClick={() => setEditing('new')}>
            Add habit
          </Button>
        </div>
      ) : (
        <>
          <div className="mb-5">
            <div className="mb-2 flex items-baseline justify-between">
              <span className="font-semibold">Today</span>
              <span className="tabular-nums text-muted">
                {doneCount} / {todays.length}
              </span>
            </div>
            <Meter value={todays.length ? doneCount / todays.length : 0} color="var(--color-habits)" />
          </div>

          <WeekStrip habits={habits} isDone={isDone} today={today} />

          {TIMES_OF_DAY.map((t) => {
            const group = todays.filter((h) => h.timeOfDay === t.id)
            if (!group.length) return null
            return (
              <section key={t.id} className="mt-6">
                <h2 className="mb-2 text-sm font-semibold uppercase tracking-wider text-muted">{t.label}</h2>
                <ul className="flex flex-col gap-2">
                  {group.map((h) => (
                    <HabitRow
                      key={h.id}
                      habit={h}
                      done={isDone(h, today)}
                      streak={habitStreak(h, doneDates.get(h.id!) ?? new Set(), today)}
                      onToggle={() => toggleHabit(today, h.id!)}
                      onEdit={() => setEditing(h)}
                    />
                  ))}
                </ul>
              </section>
            )
          })}
          {resting > 0 && (
            <p className="mt-6 text-center text-sm text-muted">
              {resting} {resting === 1 ? 'habit rests' : 'habits rest'} today
            </p>
          )}
        </>
      )}

      <HabitForm
        open={editing !== null}
        habit={editing === 'new' || editing === null ? undefined : editing}
        onClose={() => setEditing(null)}
      />
    </Page>
  )
}

function HabitRow({
  habit,
  done,
  streak,
  onToggle,
  onEdit,
}: {
  habit: Habit
  done: boolean
  streak: number
  onToggle: () => void
  onEdit: () => void
}) {
  return (
    <li className="flex items-center rounded-2xl border border-border bg-surface">
      <button type="button" onClick={onToggle} className="flex min-h-16 flex-1 items-center gap-4 px-4 text-left">
        <span
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 transition ${
            done ? 'border-habits bg-habits text-bg' : 'border-border'
          }`}
        >
          {done && (
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={3}
              strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M5 12l5 5L20 7" />
            </svg>
          )}
        </span>
        <span className="min-w-0 flex-1">
          <span className={`block truncate font-medium ${done ? 'text-muted line-through' : ''}`}>{habit.name}</span>
          {streak > 0 && <span className="text-xs text-habits">{streak} day streak</span>}
        </span>
      </button>
      <IconButton label={`Edit ${habit.name}`} path={ICONS.more} onClick={onEdit} className="mr-1" />
    </li>
  )
}

/** Mon–Sun of this week: full dot = all done, ring = some, empty = none. */
function WeekStrip({
  habits,
  isDone,
  today,
}: {
  habits: Habit[]
  isDone: (h: Habit, d: DateKey) => boolean
  today: DateKey
}) {
  const monday = startOfWeek(today)
  const days = datesBetween(monday, addDays(monday, 6))
  return (
    <div className="flex justify-between rounded-2xl border border-border bg-surface px-3 py-3">
      {days.map((d) => {
        const scheduled = habits.filter((h) => isScheduled(h, d))
        const done = scheduled.filter((h) => isDone(h, d)).length
        const future = d > today
        const state = !scheduled.length || future ? 'none' : done === scheduled.length ? 'all' : done > 0 ? 'some' : 'zero'
        const label = fromDateKey(d).toLocaleDateString(undefined, { weekday: 'narrow' })
        return (
          <div key={d} className="flex flex-col items-center gap-1.5" title={`${done}/${scheduled.length}`}>
            <span className={`text-xs ${d === today ? 'font-bold text-text' : 'text-muted'}`}>{label}</span>
            <span
              className={`h-6 w-6 rounded-full ${
                state === 'all'
                  ? 'bg-habits'
                  : state === 'some'
                    ? 'border-2 border-habits bg-habits/25'
                    : state === 'zero'
                      ? 'border-2 border-border'
                      : 'border-2 border-dashed border-border opacity-40'
              }`}
              aria-label={state === 'none' ? 'no habits' : `${done} of ${scheduled.length} done`}
            />
          </div>
        )
      })}
    </div>
  )
}
