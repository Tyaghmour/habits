import { useLiveQuery } from 'dexie-react-hooks'
import { formatElapsed, runningSession, stopTimer, useNow } from '../lib/sessions.ts'
import { Button } from './ui.tsx'

/** Banner for the timer that's currently running (if any). Survives app restarts. */
export default function RunningTimer() {
  const s = useLiveQuery(runningSession)
  const now = useNow(1000, !!s)
  if (!s) return null

  const color = s.kind === 'study' ? 'var(--color-school)' : 'var(--color-projects)'
  return (
    <div
      className="mb-4 flex items-center justify-between gap-3 rounded-2xl border p-4"
      style={{ borderColor: color, background: `color-mix(in srgb, ${color} 12%, transparent)` }}
    >
      <div className="min-w-0">
        <p className="truncate text-sm font-medium" style={{ color }}>
          {s.kind === 'study' ? 'Studying' : 'Project'}
          {s.target ? ` · ${s.target}` : ''}
        </p>
        <p className="text-2xl font-bold tabular-nums">{formatElapsed(now - s.start)}</p>
      </div>
      <Button onClick={() => stopTimer(s.id!)}>Stop</Button>
    </div>
  )
}
