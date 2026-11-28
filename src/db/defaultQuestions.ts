import { db, type Question } from './db.ts'

const yesNo = ['yes', 'no']
const yesPartlyNo = ['yes', 'partly', 'no']

/** Default check-in. Ids are permanent: renaming a label keeps its history. */
export const DEFAULT_QUESTIONS: Question[] = [
  { id: 'day', label: 'How happy are you with your day?', type: 'scale', group: 'Ratings' },
  { id: 'energy', label: 'How was your energy?', type: 'scale', group: 'Ratings' },
  { id: 'mood', label: 'How was your mood?', type: 'scale', group: 'Ratings' },
  { id: 'stress', label: 'How stressed were you?', hint: 'Lower is better', type: 'scale', group: 'Ratings' },
  { id: 'focus', label: 'How focused were you?', type: 'scale', group: 'Ratings' },
  { id: 'sleepHours', label: 'Hours of sleep', type: 'number', step: 0.5, min: 0, max: 16, unit: 'h', group: 'Body' },
  { id: 'sleepQuality', label: 'How well did you sleep?', type: 'choice', options: ['great', 'good', 'okay', 'poor', 'terrible'], group: 'Body' },
  { id: 'protein', label: 'Did you hit your protein?', type: 'choice', options: yesPartlyNo, group: 'Body' },
  { id: 'onTrack', label: 'Did you eat on track?', type: 'choice', options: yesPartlyNo, group: 'Body' },
  { id: 'trained', label: 'Did you train today?', type: 'choice', options: ['gym', 'calisthenics', 'rest'], group: 'Body' },
  { id: 'walk', label: 'Walked 30+ min?', type: 'choice', options: yesNo, group: 'Body' },
  { id: 'studyHours', label: 'Hours studied', type: 'number', step: 0.5, min: 0, max: 16, unit: 'h', group: 'Mind and time' },
  { id: 'projectHours', label: 'Time on side projects', type: 'number', step: 0.5, min: 0, max: 16, unit: 'h', group: 'Mind and time' },
  { id: 'screen', label: 'Phone time', type: 'choice', options: ['under 2 h', '2–4 h', 'over 4 h'], group: 'Mind and time' },
  { id: 'social', label: 'Meaningful social time?', type: 'choice', options: yesNo, group: 'Mind and time' },
].map((q, i) => ({ ...q, order: i, active: true }) as Question)

/** Add any default question that isn't in the database yet. Never overwrites edits. */
export async function ensureDefaultQuestions(): Promise<void> {
  const existing = new Set(await db.questions.toCollection().primaryKeys())
  const missing = DEFAULT_QUESTIONS.filter((q) => !existing.has(q.id))
  if (missing.length) await db.questions.bulkAdd(missing)
}
