import { useLiveQuery } from 'dexie-react-hooks'
import Page from '../components/Page.tsx'
import ReviewBanner from '../components/ReviewBanner.tsx'
import RunningTimer from '../components/RunningTimer.tsx'
import { Card, CardTitle } from '../components/ui.tsx'
import { db, type DateKey } from '../db/db.ts'
import { BACKUP_REMINDER_DAYS, daysSinceBackup } from '../lib/backup.ts'
import { todayKey, yesterdayKey } from '../lib/dates.ts'
import { pillarDef } from '../lib/pillars.ts'
import { useSetting } from '../lib/settings.ts'
import { fmt1, periodStats } from '../lib/stats.ts'
import { checkinStreak } from '../lib/streak.ts'
import type { Tab } from '../components/TabBar.tsx'
import type { LogSection } from './Log.tsx'

/** Before this hour, the check-in defaults to yesterday (a 1 am check-in is about last night). */
const DAY_ROLLOVER_HOUR = 4

interface Props {
  onOpenCheckin: (date: DateKey) => void
  onOpenReview: (weekStart: DateKey) => void
  onNavigate: (tab: Tab, section?: LogSection) => void
}

export default function Home({ onOpenCheckin, onOpenReview, onNavigate }: Props) {
  const today = todayKey()
  const yesterday = yesterdayKey()
  const lastBackup = useSetting('lastBackup')

  // useLiveQuery re-runs whenever the tables it reads change, so everything here stays current.
  const data = useLiveQuery(async () => {
    const [[t, y], streak, stats, backupDays] = await Promise.all([
      db.checkins.bulkGet([today, yesterday]),
      checkinStreak(),
      periodStats(today, today),
      daysSinceBackup(lastBackup),
    ])
    return { done: { today: !!t, yesterday: !!y }, streak, stats, backupDays }
  }, [today, yesterday, lastBackup])

  if (!data) return <Page title="Home" />
  const { done, streak, stats, backupDays } = data

  const earlyMorning = new Date().getHours() < DAY_ROLLOVER_HOUR
  const primary = earlyMorning && !done.yesterday ? yesterday : today
  const primaryDone = primary === today ? done.today : done.yesterday
  const offerYesterday = primary === today && !done.yesterday

  return (
    <Page title="Home">
      {backupDays !== null && backupDays >= BACKUP_REMINDER_DAYS && (
        <button
          type="button"
          onClick={() => onNavigate('settings')}
          className="mb-4 w-full rounded-2xl border border-fitness/50 bg-fitness/10 p-4 text-left text-sm"
        >
          <span className="font-semibold text-fitness">Back up your data</span>
          <span className="block text-muted">It's been {backupDays} days. Tap to export a backup.</span>
        </button>
      )}

      <ReviewBanner onOpen={onOpenReview} />
      <RunningTimer />

      {!primaryDone ? (
        <button
          type="button"
          onClick={() => onOpenCheckin(primary)}
          className="w-full rounded-3xl bg-gradient-to-br from-sleep/30 to-school/20 p-6 text-left ring-1 ring-sleep/40 transition active:scale-[0.99]"
        >
          <p className="text-sm font-semibold uppercase tracking-wider text-sleep">
            {primary === today ? 'Evening check-in' : "Yesterday's check-in"}
          </p>
          <p className="mt-2 text-2xl font-bold">How did {primary === today ? 'today' : 'yesterday'} go?</p>
          <p className="mt-1 text-muted">About a minute · one tap per question</p>
          <span className="mt-5 inline-flex min-h-12 items-center rounded-2xl bg-text px-6 font-semibold text-bg">
            Start
          </span>
        </button>
      ) : (
        <div className="flex items-center justify-between rounded-3xl border border-border bg-surface p-5">
          <div>
            <p className="font-semibold">Check-in done ✓</p>
            <p className="text-sm text-muted">
              {primary === today ? 'Today' : 'Yesterday'} is logged · {streak} day streak
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenCheckin(primary)}
            className="min-h-11 rounded-xl px-4 font-medium text-muted active:bg-surface-2"
          >
            Edit
          </button>
        </div>
      )}

      {offerYesterday && (
        <button
          type="button"
          onClick={() => onOpenCheckin(yesterday)}
          className="mt-3 min-h-11 w-full rounded-2xl border border-dashed border-border px-4 text-sm text-muted active:bg-surface"
        >
          Missed yesterday? Fill it in
        </button>
      )}

      <div className="mt-6 grid grid-cols-2 gap-3">
        <QuickButton label="Weight" color="var(--color-fitness)" onClick={() => onNavigate('log', 'weight')} />
        <QuickButton label="Study timer" color="var(--color-school)" onClick={() => onNavigate('log', 'study')} />
        <QuickButton label="Project timer" color="var(--color-projects)" onClick={() => onNavigate('log', 'project')} />
        <QuickButton label="Workout / walk" color="var(--color-fitness)" onClick={() => onNavigate('log', 'activity')} />
      </div>

      <Card className="mt-6">
        <CardTitle right={!primaryDone && <span className="text-sm text-muted">{streak} day streak</span>}>Today</CardTitle>
        <ul className="flex flex-col gap-3 text-sm">
          <SummaryRow pillar="school" value={`${fmt1(stats.studyHours)} h studied`} />
          <SummaryRow
            pillar="fitness"
            value={[stats.workoutDays ? 'Trained ✓' : 'No workout yet', stats.walkDays ? 'walked ✓' : null]
              .filter(Boolean)
              .join(' · ')}
          />
          <SummaryRow pillar="projects" value={`${fmt1(stats.projectHours)} h on projects`} />
          <SummaryRow pillar="sleep" value={stats.avgSleep === null ? 'Logged in check-in' : `${fmt1(stats.avgSleep)} h last night`} />
          <SummaryRow
            pillar="habits"
            value={stats.habitsScheduled ? `${stats.habitsDone} / ${stats.habitsScheduled} done` : 'None today'}
            onClick={() => onNavigate('habits')}
          />
        </ul>
      </Card>
    </Page>
  )
}

function QuickButton({ label, color, onClick }: { label: string; color: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-16 items-center gap-3 rounded-2xl border border-border bg-surface px-4 text-left font-medium transition active:scale-[0.98]"
    >
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-lg font-bold" style={{ background: color, color: 'var(--color-bg)' }}>
        +
      </span>
      {label}
    </button>
  )
}

function SummaryRow({ pillar, value, onClick }: { pillar: Parameters<typeof pillarDef>[0]; value: string; onClick?: () => void }) {
  const p = pillarDef(pillar)
  const content = (
    <>
      <span className="flex items-center gap-2">
        <span className="h-2.5 w-2.5 rounded-full" style={{ background: p.color }} />
        {p.label}
      </span>
      <span className="text-muted">{value}</span>
    </>
  )
  return (
    <li>
      {onClick ? (
        <button type="button" onClick={onClick} className="flex w-full items-center justify-between text-left">
          {content}
        </button>
      ) : (
        <div className="flex items-center justify-between">{content}</div>
      )}
    </li>
  )
}
