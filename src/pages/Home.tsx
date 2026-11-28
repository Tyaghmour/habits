import { useLiveQuery } from 'dexie-react-hooks'
import Page from '../components/Page.tsx'
import { db, type DateKey } from '../db/db.ts'
import { todayKey, yesterdayKey } from '../lib/dates.ts'
import { checkinStreak } from '../lib/streak.ts'

/** Before this hour, the check-in defaults to yesterday (a 1 am check-in is about last night). */
const DAY_ROLLOVER_HOUR = 4

export default function Home({ onOpenCheckin }: { onOpenCheckin: (date: DateKey) => void }) {
  const today = todayKey()
  const yesterday = yesterdayKey()

  // useLiveQuery re-runs whenever the checkins table changes, so the card updates after saving.
  const done = useLiveQuery(async () => {
    const [t, y] = await db.checkins.bulkGet([today, yesterday])
    return { today: !!t, yesterday: !!y }
  }, [today, yesterday])
  const streak = useLiveQuery(checkinStreak, [])

  if (!done) return <Page title="Home" />

  const earlyMorning = new Date().getHours() < DAY_ROLLOVER_HOUR
  const primary = earlyMorning && !done.yesterday ? yesterday : today
  const primaryDone = primary === today ? done.today : done.yesterday
  const offerYesterday = primary === today && !done.yesterday

  return (
    <Page title="Home">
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
            <p className="text-sm text-muted">{primary === today ? 'Today' : 'Yesterday'} is logged.</p>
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

      <div className="mt-6 flex items-center gap-4 rounded-2xl border border-border bg-surface p-5">
        <span className="text-3xl font-bold tabular-nums text-habits">{streak ?? 0}</span>
        <div>
          <p className="font-semibold">Check-in streak</p>
          <p className="text-sm text-muted">{streak === 1 ? 'day' : 'days'} in a row</p>
        </div>
      </div>
    </Page>
  )
}
