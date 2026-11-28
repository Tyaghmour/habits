import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import Page from '../components/Page.tsx'
import ReviewBanner from '../components/ReviewBanner.tsx'
import TrendChart, { type Point } from '../components/TrendChart.tsx'
import { Card, CardTitle, Meter } from '../components/ui.tsx'
import { db, type DateKey } from '../db/db.ts'
import { HEX } from '../lib/colors.ts'
import { MIN_DAYS, buildFactors, correlate } from '../lib/correlations.ts'
import { addDays, todayKey } from '../lib/dates.ts'
import { habitStreak } from '../lib/habits.ts'
import { PILLARS, pillarDef } from '../lib/pillars.ts'
import { useSetting } from '../lib/settings.ts'
import { datesBetween, fmt1, periodStats, sevenDayAverage, startOfWeek } from '../lib/stats.ts'
import { checkinStreak } from '../lib/streak.ts'
import { currentGoalsWeek } from '../review/reviewWeek.ts'
import { WEIGHT_UNIT, kgToLb } from '../lib/units.ts'

type Range = 'week' | 'month'

export default function Insights({ onOpenReview }: { onOpenReview: (weekStart: DateKey) => void }) {
  const [range, setRange] = useState<Range>('week')
  const today = todayKey()
  const from = addDays(today, range === 'week' ? -6 : -29)
  const sleepTarget = useSetting('sleepTarget')

  const data = useLiveQuery(async () => {
    const [stats, checkins, weights, questions, goalsReview, weekStats] = await Promise.all([
      periodStats(from, today),
      db.checkins.orderBy('date').toArray(),
      db.weights.orderBy('date').toArray(),
      db.questions.orderBy('order').toArray(),
      db.weeklyReviews.get(currentGoalsWeek()),
      periodStats(startOfWeek(today), today),
    ])
    return { stats, checkins, weights, questions, goalsReview, weekStats }
  }, [from, today])

  if (!data) return <Page title="Insights" />
  const { stats, checkins, weights, questions, goalsReview, weekStats } = data
  const dates = datesBetween(from, today)

  const byDate = new Map(checkins.map((c) => [c.date, c]))
  const ratingPoints: Point[] = dates.map((d) => {
    const v = byDate.get(d)?.answers.day
    return { date: d, value: typeof v === 'number' ? v : null }
  })
  const hasRatings = ratingPoints.some((p) => p.value !== null)

  // Stored in kg, charted in lbs.
  const weightPoints: Point[] = dates.map((d) => {
    const kg = sevenDayAverage(weights, d)
    return { date: d, value: kg === null ? null : kgToLb(kg) }
  })
  const hasWeight = weightPoints.some((p) => p.value !== null)

  const { ready, pending } = correlate(checkins, buildFactors(questions, sleepTarget))
  const goals = goalsReview?.goals ?? []

  return (
    <Page title="Insights">
      <ReviewBanner onOpen={onOpenReview} />

      <div className="mb-4 grid grid-cols-2 rounded-2xl bg-surface p-1" role="tablist">
        {(['week', 'month'] as const).map((r) => (
          <button
            key={r}
            type="button"
            role="tab"
            aria-selected={range === r}
            onClick={() => setRange(r)}
            className={`min-h-11 rounded-xl font-medium ${range === r ? 'bg-surface-2 text-text' : 'text-muted'}`}
          >
            {r === 'week' ? 'Week' : 'Month'}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-4">
        <Card>
          <CardTitle right={<span className="text-sm text-muted">{range === 'week' ? 'Last 7 days' : 'Last 30 days'}</span>}>
            Progress
          </CardTitle>
          <ul className="flex flex-col gap-4">
            <PillarRow pillar="school" value={`${fmt1(stats.studyHours)} h studied`} />
            <PillarRow pillar="fitness" value={`${stats.workoutDays} workout days · ${stats.walkDays} walks`} />
            <PillarRow pillar="projects" value={`${fmt1(stats.projectHours)} h on projects`} />
            <PillarRow
              pillar="sleep"
              value={`${fmt1(stats.avgSleep)} h avg · target ${sleepTarget} h`}
              meter={stats.avgSleep === null ? undefined : stats.avgSleep / sleepTarget}
            />
            <PillarRow
              pillar="habits"
              value={stats.habitRate === null ? 'No habits scheduled' : `${Math.round(stats.habitRate * 100)}% done`}
              meter={stats.habitRate ?? undefined}
            />
          </ul>
          <p className="mt-4 text-sm text-muted">
            {stats.checkins} of {stats.days} days checked in · avg day {fmt1(stats.avgDay)}
          </p>
        </Card>

        {goals.length > 0 && (
          <Card>
            <CardTitle>This week's goals</CardTitle>
            <ul className="flex flex-col gap-4">
              {goals.map((g, i) => {
                const p = pillarDef(g.pillar)
                const current = p.metric(weekStats)
                return (
                  <li key={i}>
                    <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
                      <span className="flex items-center gap-2">
                        <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: p.color }} />
                        {g.text}
                      </span>
                      {g.target !== undefined && (
                        <span className="shrink-0 tabular-nums text-muted">
                          {fmt1(current)} / {g.target}
                        </span>
                      )}
                    </div>
                    {g.target !== undefined && <Meter value={(current ?? 0) / g.target} color={p.color} />}
                  </li>
                )
              })}
            </ul>
          </Card>
        )}

        <Card>
          <CardTitle color="var(--color-sleep)">Day rating</CardTitle>
          {hasRatings ? (
            <TrendChart data={ratingPoints} color={HEX.sleep} domain={[1, 10]} ticks={[1, 4, 7, 10]} />
          ) : (
            <p className="text-sm text-muted">Do a check-in to start the trend.</p>
          )}
        </Card>

        <Card>
          <CardTitle color="var(--color-fitness)">Weight · 7-day average</CardTitle>
          {hasWeight ? (
            <TrendChart data={weightPoints} color={HEX.fitness} unit={` ${WEIGHT_UNIT}`} domain={[(min: number) => Math.floor(min - 1), (max: number) => Math.ceil(max + 1)]} />
          ) : (
            <p className="text-sm text-muted">Log your weight on the Log tab to see the trend.</p>
          )}
        </Card>

        <Card>
          <CardTitle>What goes with good days</CardTitle>
          {ready.length === 0 ? (
            <p className="text-sm text-muted">
              Patterns appear once a factor has {MIN_DAYS} days of check-ins with both outcomes.
              {pending.length > 0 && ` Most data so far: ${Math.max(...pending.map((p) => p.days))} days.`}
            </p>
          ) : (
            <ul className="flex flex-col gap-3">
              {ready.map((c) => (
                <li key={c.factor.id} className="rounded-xl bg-surface-2 p-4">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="font-medium">{c.factor.label}</span>
                    <span className={`font-semibold tabular-nums ${c.diff >= 0 ? 'text-habits' : 'text-red-400'}`}>
                      {c.diff >= 0 ? '+' : '−'}
                      {fmt1(Math.abs(c.diff))}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-muted">
                    Day rating {fmt1(c.withAvg)} when yes ({c.withDays} d) vs {fmt1(c.withoutAvg)} when no (
                    {c.withoutDays} d)
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Streaks today={today} />
      </div>
    </Page>
  )
}

function PillarRow({ pillar, value, meter }: { pillar: (typeof PILLARS)[number]['id']; value: string; meter?: number }) {
  const p = pillarDef(pillar)
  return (
    <li>
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        <span className="flex items-center gap-2 font-medium">
          <span className="h-2.5 w-2.5 rounded-full" style={{ background: p.color }} />
          {p.label}
        </span>
        <span className="text-right text-sm tabular-nums text-muted">{value}</span>
      </div>
      {meter !== undefined && <Meter value={meter} color={p.color} />}
    </li>
  )
}

function Streaks({ today }: { today: DateKey }) {
  const data = useLiveQuery(async () => {
    const [checkin, habits, logs] = await Promise.all([
      checkinStreak(),
      db.habits.filter((h) => !h.archived).toArray(),
      db.habitLogs.filter((l) => l.done).toArray(),
    ])
    const habitStreaks = habits
      .map((h) => ({
        name: h.name,
        streak: habitStreak(h, new Set(logs.filter((l) => l.habitId === h.id).map((l) => l.date)), today),
      }))
      .filter((h) => h.streak > 0)
      .sort((a, b) => b.streak - a.streak)
      .slice(0, 5)
    return { checkin, habitStreaks }
  }, [today])
  if (!data) return null
  return (
    <Card>
      <CardTitle>Streaks</CardTitle>
      <ul className="flex flex-col gap-2 text-sm">
        <li className="flex justify-between">
          <span>Check-in</span>
          <span className="font-semibold tabular-nums">{data.checkin} d</span>
        </li>
        {data.habitStreaks.map((h) => (
          <li key={h.name} className="flex justify-between">
            <span className="truncate">{h.name}</span>
            <span className="font-semibold tabular-nums text-habits">{h.streak} d</span>
          </li>
        ))}
      </ul>
    </Card>
  )
}
