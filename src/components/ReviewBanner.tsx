import { useLiveQuery } from 'dexie-react-hooks'
import type { DateKey } from '../db/db.ts'
import { reviewDue } from '../review/reviewWeek.ts'

/** Shown on Sundays (and Monday as a catch-up) until the weekly review is done. */
export default function ReviewBanner({ onOpen }: { onOpen: (weekStart: DateKey) => void }) {
  const week = useLiveQuery(reviewDue)
  if (!week) return null
  return (
    <button
      type="button"
      onClick={() => onOpen(week)}
      className="mb-4 flex w-full items-center justify-between gap-3 rounded-2xl border border-projects/50 bg-projects/10 p-4 text-left active:scale-[0.99]"
    >
      <span>
        <span className="block font-semibold text-projects">Weekly review</span>
        <span className="text-sm text-muted">Look back, then set next week's goals</span>
      </span>
      <span className="rounded-xl bg-text px-4 py-2 text-sm font-semibold text-bg">Start</span>
    </button>
  )
}
