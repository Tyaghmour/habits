import type { Pillar } from '../db/db.ts'
import type { PeriodStats } from './stats.ts'

export interface PillarDef {
  id: Pillar
  label: string
  color: string // CSS variable
  /** What a weekly goal target measures, e.g. "hours studied". */
  unit: string
  /** The number a goal target is compared against. */
  metric: (s: PeriodStats) => number | null
}

export const PILLARS: PillarDef[] = [
  { id: 'school', label: 'School', color: 'var(--color-school)', unit: 'h studied', metric: (s) => s.studyHours },
  { id: 'fitness', label: 'Fitness', color: 'var(--color-fitness)', unit: 'workout days', metric: (s) => s.workoutDays },
  { id: 'projects', label: 'Projects', color: 'var(--color-projects)', unit: 'h on projects', metric: (s) => s.projectHours },
  { id: 'sleep', label: 'Sleep', color: 'var(--color-sleep)', unit: 'h avg sleep', metric: (s) => s.avgSleep },
  {
    id: 'habits',
    label: 'Habits',
    color: 'var(--color-habits)',
    unit: '% habits done',
    metric: (s) => (s.habitRate === null ? null : Math.round(s.habitRate * 100)),
  },
]

export const pillarDef = (id: Pillar) => PILLARS.find((p) => p.id === id)!
