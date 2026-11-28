import { useState } from 'react'
import { db, type Habit } from '../db/db.ts'
import { todayKey } from '../lib/dates.ts'
import { TIMES_OF_DAY, WEEKDAYS } from '../lib/habits.ts'
import { Button, Chip, Sheet, inputClass } from './ui.tsx'

/** Add a habit (habit = undefined) or edit/archive an existing one. */
export default function HabitForm({ habit, open, onClose }: { habit?: Habit; open: boolean; onClose: () => void }) {
  return (
    <Sheet open={open} onClose={onClose} title={habit ? 'Edit habit' : 'New habit'}>
      {/* key resets the form state each time a different habit is opened */}
      {open && <HabitFields key={habit?.id ?? 'new'} habit={habit} onDone={onClose} />}
    </Sheet>
  )
}

function HabitFields({ habit, onDone }: { habit?: Habit; onDone: () => void }) {
  const [name, setName] = useState(habit?.name ?? '')
  const [timeOfDay, setTimeOfDay] = useState<Habit['timeOfDay']>(habit?.timeOfDay ?? 'any')
  const [days, setDays] = useState<number[]>(habit?.activeDays ?? [0, 1, 2, 3, 4, 5, 6])

  const toggleDay = (d: number) => setDays((ds) => (ds.includes(d) ? ds.filter((x) => x !== d) : [...ds, d]))
  const valid = name.trim().length > 0 && days.length > 0

  const save = async () => {
    if (!valid) return
    if (habit?.id) {
      await db.habits.update(habit.id, { name: name.trim(), timeOfDay, activeDays: days })
    } else {
      const count = await db.habits.count()
      await db.habits.add({
        name: name.trim(),
        timeOfDay,
        activeDays: days,
        since: todayKey(),
        order: count,
        archived: false,
      })
    }
    onDone()
  }

  const setArchived = async (archived: boolean) => {
    await db.habits.update(habit!.id!, { archived })
    onDone()
  }

  return (
    <div className="flex flex-col gap-5">
      <input
        autoFocus={!habit}
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="e.g. Read 10 pages"
        className={inputClass}
        aria-label="Habit name"
      />
      <div>
        <p className="mb-2 text-sm text-muted">When</p>
        <div className="flex flex-wrap gap-2">
          {TIMES_OF_DAY.map((t) => (
            <Chip key={t.id} active={t.id === timeOfDay} color="var(--color-habits)" onClick={() => setTimeOfDay(t.id)}>
              {t.label}
            </Chip>
          ))}
        </div>
      </div>
      <div>
        <p className="mb-2 text-sm text-muted">Active days</p>
        <div className="flex justify-between gap-1">
          {WEEKDAYS.map((w) => (
            <button
              key={w.day}
              type="button"
              onClick={() => toggleDay(w.day)}
              className={`h-11 w-11 rounded-full text-sm font-semibold ${
                days.includes(w.day) ? 'bg-habits text-bg' : 'bg-surface-2 text-muted'
              }`}
            >
              {w.short}
            </button>
          ))}
        </div>
      </div>
      <Button onClick={save} disabled={!valid} style={{ background: 'var(--color-habits)' }}>
        {habit ? 'Save' : 'Add habit'}
      </Button>
      {habit && (
        <Button variant={habit.archived ? 'secondary' : 'danger'} onClick={() => setArchived(!habit.archived)}>
          {habit.archived ? 'Restore habit' : 'Archive habit'}
        </Button>
      )}
    </div>
  )
}
