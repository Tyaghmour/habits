import { useEffect, useState } from 'react'
import { Button, ICONS, IconButton, SmallStepper, inputClass } from '../components/ui.tsx'
import { NextButton } from '../checkin/inputs.tsx'
import { db, type DateKey, type Pillar, type WeeklyGoal, type WeeklyReview as Review } from '../db/db.ts'
import { addDays, fromDateKey } from '../lib/dates.ts'
import { PILLARS, pillarDef } from '../lib/pillars.ts'
import { getSetting } from '../lib/settings.ts'
import { fmt1, periodStats, type PeriodStats } from '../lib/stats.ts'

const STEPS = ["Last week's goals", 'Week in numbers', 'Reflect', "Next week's goals"]
const MAX_GOALS = 3

/** Sensible starting target + step per pillar when you add a number to a goal. */
const TARGET_DEFAULTS: Record<Pillar, { start: number; step: number }> = {
  school: { start: 10, step: 1 },
  fitness: { start: 3, step: 1 },
  projects: { start: 5, step: 1 },
  sleep: { start: 8, step: 0.5 },
  habits: { start: 80, step: 5 },
}

interface Loaded {
  stats: PeriodStats
  prev?: Review
  existing?: Review
}

/** Goals with a target are checked against tracked data; the rest you mark yourself. */
const autoHit = (g: WeeklyGoal, stats: PeriodStats) => {
  if (g.target === undefined) return undefined
  const v = pillarDef(g.pillar).metric(stats)
  return v !== null && v >= g.target
}

export default function WeeklyReview({ weekStart, onClose }: { weekStart: DateKey; onClose: () => void }) {
  const [loaded, setLoaded] = useState<Loaded | null>(null)
  const [step, setStep] = useState(0)
  const [hits, setHits] = useState<(boolean | undefined)[]>([])
  const [wentWell, setWentWell] = useState('')
  const [gotInWay, setGotInWay] = useState('')
  const [goals, setGoals] = useState<WeeklyGoal[]>([])
  const [sleepTarget, setSleepTarget] = useState(8)

  useEffect(() => {
    ;(async () => {
      const [stats, prev, existing, sleep] = await Promise.all([
        periodStats(weekStart, addDays(weekStart, 6)),
        db.weeklyReviews.get(addDays(weekStart, -7)),
        db.weeklyReviews.get(weekStart),
        getSetting('sleepTarget'),
      ])
      setLoaded({ stats, prev, existing })
      setHits(prev?.goals.map((g) => autoHit(g, stats) ?? g.hit) ?? [])
      setWentWell(existing?.wentWell ?? '')
      setGotInWay(existing?.gotInWay ?? '')
      setGoals(existing?.goals ?? [])
      setSleepTarget(sleep)
    })()
  }, [weekStart])

  if (!loaded) return <div className="fixed inset-0 z-20 bg-bg" />
  const { stats, prev, existing } = loaded

  const save = async () => {
    const cleaned = goals
      .map((g) => ({ ...g, text: g.text.trim() || (g.target !== undefined ? `${g.target} ${pillarDef(g.pillar).unit}` : '') }))
      .filter((g) => g.text)
    await db.transaction('rw', db.weeklyReviews, async () => {
      if (prev) await db.weeklyReviews.update(prev.weekStart, { goals: prev.goals.map((g, i) => ({ ...g, hit: hits[i] })) })
      await db.weeklyReviews.put({
        weekStart,
        goals: cleaned,
        wentWell: wentWell.trim() || undefined,
        gotInWay: gotInWay.trim() || undefined,
        createdAt: existing?.createdAt ?? Date.now(),
      })
    })
    onClose()
  }

  const range = `${fmtDay(weekStart)} – ${fmtDay(addDays(weekStart, 6))}`

  return (
    <div
      className="fixed inset-0 z-20 flex flex-col bg-bg"
      style={{
        paddingTop: 'calc(env(safe-area-inset-top) + 0.75rem)',
        paddingBottom: 'calc(env(safe-area-inset-bottom) + 1rem)',
      }}
    >
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col overflow-hidden px-4">
        <div className="flex items-center gap-2">
          <IconButton label="Back" onClick={() => setStep((s) => s - 1)} disabled={step === 0} path={ICONS.back} />
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-2">
            <div className="h-full rounded-full bg-projects transition-all" style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} />
          </div>
          <IconButton label="Close" onClick={() => confirm('Close without saving?') && onClose()} path={ICONS.close} />
        </div>

        <div className="mb-6 pt-6">
          <div className="mb-2 flex items-baseline justify-between text-sm font-semibold uppercase tracking-wider">
            <span className="text-projects">Weekly review</span>
            <span className="text-xs font-medium normal-case tracking-normal text-muted">{range}</span>
          </div>
          <h2 className="text-3xl font-bold">{STEPS[step]}</h2>
        </div>

        <div className="-mx-4 flex-1 overflow-y-auto px-4 pb-4">
          {step === 0 &&
            (prev?.goals.length ? (
              <ul className="flex flex-col gap-3">
                {prev.goals.map((g, i) => {
                  const auto = autoHit(g, stats)
                  const p = pillarDef(g.pillar)
                  return (
                    <li key={i} className="rounded-2xl border border-border bg-surface p-4">
                      <p className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider" style={{ color: p.color }}>
                        {p.label}
                      </p>
                      <p className="mb-3 font-medium">{g.text}</p>
                      {auto !== undefined ? (
                        <p className={`text-sm font-semibold ${auto ? 'text-habits' : 'text-red-400'}`}>
                          {fmt1(p.metric(stats))} / {g.target} {p.unit} · {auto ? 'Hit ✓' : 'Missed'}
                        </p>
                      ) : (
                        <div className="grid grid-cols-2 gap-2">
                          {[true, false].map((v) => (
                            <button
                              key={String(v)}
                              type="button"
                              onClick={() => setHits((h) => h.map((x, j) => (j === i ? v : x)))}
                              className={`min-h-11 rounded-xl font-medium ${
                                hits[i] === v ? (v ? 'bg-habits text-bg' : 'bg-red-400 text-bg') : 'bg-surface-2'
                              }`}
                            >
                              {v ? 'Hit' : 'Missed'}
                            </button>
                          ))}
                        </div>
                      )}
                    </li>
                  )
                })}
              </ul>
            ) : (
              <p className="text-muted">No goals were set for this week. You'll set some at the end.</p>
            ))}

          {step === 1 && (
            <div className="grid grid-cols-2 gap-3">
              <Tile label="Check-ins" value={`${stats.checkins}/${stats.days}`} />
              <Tile label="Avg day rating" value={fmt1(stats.avgDay)} color="var(--color-sleep)" />
              <Tile label="Hours studied" value={fmt1(stats.studyHours)} color="var(--color-school)" />
              <Tile label="Project hours" value={fmt1(stats.projectHours)} color="var(--color-projects)" />
              <Tile label="Workout days" value={String(stats.workoutDays)} color="var(--color-fitness)" />
              <Tile label="Walks" value={String(stats.walkDays)} color="var(--color-fitness)" />
              <Tile label={`Avg sleep (target ${sleepTarget})`} value={fmt1(stats.avgSleep)} color="var(--color-sleep)" />
              <Tile
                label="Habits done"
                value={stats.habitRate === null ? '—' : `${Math.round(stats.habitRate * 100)}%`}
                color="var(--color-habits)"
              />
            </div>
          )}

          {step === 2 && (
            <div className="flex flex-col gap-5">
              <TextArea label="What went well this week?" value={wentWell} onChange={setWentWell} />
              <TextArea label="What got in the way?" value={gotInWay} onChange={setGotInWay} />
            </div>
          )}

          {step === 3 && (
            <div className="flex flex-col gap-6">
              <p className="text-sm text-muted">
                1–{MAX_GOALS} goals per pillar, all optional. Add a number and it's checked automatically next week.
              </p>
              {PILLARS.map((p) => (
                <PillarGoals
                  key={p.id}
                  pillar={p.id}
                  goals={goals}
                  setGoals={setGoals}
                  sleepTarget={sleepTarget}
                />
              ))}
            </div>
          )}
        </div>

        <div className="pt-3">
          {step < STEPS.length - 1 ? (
            <NextButton onClick={() => setStep((s) => s + 1)} />
          ) : (
            <NextButton label="Save review" onClick={save} />
          )}
        </div>
      </div>
    </div>
  )
}

function PillarGoals({
  pillar,
  goals,
  setGoals,
  sleepTarget,
}: {
  pillar: Pillar
  goals: WeeklyGoal[]
  setGoals: React.Dispatch<React.SetStateAction<WeeklyGoal[]>>
  sleepTarget: number
}) {
  const p = pillarDef(pillar)
  // Work with indexes into the shared goals array so edits stay in place.
  const mine = goals.map((g, i) => ({ g, i })).filter(({ g }) => g.pillar === pillar)
  const update = (i: number, patch: Partial<WeeklyGoal>) =>
    setGoals((gs) => gs.map((g, j) => (j === i ? { ...g, ...patch } : g)))
  const remove = (i: number) => setGoals((gs) => gs.filter((_, j) => j !== i))
  const defaults = TARGET_DEFAULTS[pillar]

  return (
    <section>
      <h3 className="mb-2 flex items-center gap-2 font-semibold">
        <span className="h-2.5 w-2.5 rounded-full" style={{ background: p.color }} />
        {p.label}
      </h3>
      <div className="flex flex-col gap-2">
        {mine.map(({ g, i }) => (
          <div key={i} className="rounded-2xl border border-border bg-surface p-3">
            <div className="flex items-center gap-2">
              <input
                value={g.text}
                onChange={(e) => update(i, { text: e.target.value })}
                placeholder={`Goal for ${p.label.toLowerCase()}`}
                className={inputClass}
              />
              <IconButton label="Remove goal" path={ICONS.close} onClick={() => remove(i)} />
            </div>
            <div className="mt-2 flex items-center justify-between gap-2">
              {g.target === undefined ? (
                <button
                  type="button"
                  className="min-h-11 text-sm text-muted underline-offset-4 active:underline"
                  onClick={() => update(i, { target: pillar === 'sleep' ? sleepTarget : defaults.start })}
                >
                  + Add a number to track
                </button>
              ) : (
                <>
                  <SmallStepper value={g.target} step={defaults.step} onChange={(v) => update(i, { target: v })} />
                  <span className="text-right text-xs text-muted">
                    {p.unit}
                    <button type="button" className="ml-2 min-h-11 underline" onClick={() => update(i, { target: undefined })}>
                      remove
                    </button>
                  </span>
                </>
              )}
            </div>
          </div>
        ))}
        {mine.length < MAX_GOALS && (
          <Button
            variant="secondary"
            className="text-sm"
            onClick={() => setGoals((gs) => [...gs, { pillar, text: '' }])}
          >
            + Add {p.label.toLowerCase()} goal
          </Button>
        )}
      </div>
    </section>
  )
}

function Tile({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div className="rounded-2xl border border-border bg-surface p-4">
      {color && <div className="mb-2 h-1 w-6 rounded-full" style={{ background: color }} />}
      <p className="text-2xl font-bold tabular-nums">{value}</p>
      <p className="text-sm text-muted">{label}</p>
    </div>
  )
}

function TextArea({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="flex flex-col gap-2">
      <span className="font-medium">{label}</span>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={4}
        placeholder="Optional"
        className="resize-none rounded-2xl border border-border bg-surface p-4 text-base outline-none focus:border-muted"
      />
    </label>
  )
}

const fmtDay = (d: DateKey) => fromDateKey(d).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })
