import type { Checkin, Question } from '../db/db.ts'
import { average } from './stats.ts'

type Answers = Checkin['answers']

/** A yes/no condition on a day's answers (undefined = not answered that day). */
export interface Factor {
  id: string
  label: string
  test: (a: Answers) => boolean | undefined
}

export const MIN_DAYS = 14
const MIN_PER_GROUP = 3

const isNum = (v: unknown): v is number => typeof v === 'number'

const YES_LABELS: Record<string, string> = {
  protein: 'Hit protein',
  onTrack: 'Ate on track',
  walk: 'Walked 30+ min',
  social: 'Meaningful social time',
}

/** Turn check-in questions into factors we can compare day ratings against. */
export function buildFactors(questions: Question[], sleepTarget: number): Factor[] {
  const out: Factor[] = []
  for (const q of questions) {
    const v = (a: Answers) => a[q.id]
    switch (q.id) {
      case 'sleepHours':
        out.push({ id: q.id, label: `Slept ${sleepTarget} h+`, test: (a) => (isNum(v(a)) ? (v(a) as number) >= sleepTarget : undefined) })
        break
      case 'sleepQuality':
        out.push({ id: q.id, label: 'Slept well', test: (a) => (v(a) === undefined ? undefined : v(a) === 'great' || v(a) === 'good') })
        break
      case 'trained':
        out.push({ id: q.id, label: 'Trained', test: (a) => (v(a) === undefined ? undefined : v(a) !== 'rest') })
        break
      case 'screen':
        out.push({ id: q.id, label: 'Phone under 2 h', test: (a) => (v(a) === undefined ? undefined : v(a) === 'under 2 h') })
        break
      case 'studyHours':
        out.push({ id: q.id, label: 'Studied 2 h+', test: (a) => (isNum(v(a)) ? (v(a) as number) >= 2 : undefined) })
        break
      case 'projectHours':
        out.push({ id: q.id, label: 'Worked on projects', test: (a) => (isNum(v(a)) ? (v(a) as number) > 0 : undefined) })
        break
      default:
        // Any yes/no style question (including ones you add) becomes a factor.
        if (q.type === 'choice' && q.options?.includes('yes')) {
          out.push({
            id: q.id,
            label: YES_LABELS[q.id] ?? q.label.replace(/\?$/, ''),
            test: (a) => (v(a) === undefined ? undefined : v(a) === 'yes'),
          })
        }
    }
  }
  return out
}

export interface Correlation {
  factor: Factor
  withAvg: number
  withoutAvg: number
  withDays: number
  withoutDays: number
  diff: number
}

/** Compare the average day rating on days with vs without each factor. */
export function correlate(checkins: Checkin[], factors: Factor[]) {
  const ready: Correlation[] = []
  const pending: { factor: Factor; days: number }[] = []
  for (const factor of factors) {
    const yes: number[] = []
    const no: number[] = []
    for (const c of checkins) {
      const day = c.answers.day
      const t = factor.test(c.answers)
      if (!isNum(day) || t === undefined) continue
      ;(t ? yes : no).push(day)
    }
    const days = yes.length + no.length
    if (days < MIN_DAYS || yes.length < MIN_PER_GROUP || no.length < MIN_PER_GROUP) {
      pending.push({ factor, days })
      continue
    }
    const withAvg = average(yes)!
    const withoutAvg = average(no)!
    ready.push({ factor, withAvg, withoutAvg, withDays: yes.length, withoutDays: no.length, diff: withAvg - withoutAvg })
  }
  ready.sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff))
  return { ready, pending }
}
