import { useEffect, useRef, useState } from 'react'
import { db, type Checkin, type DateKey, type Question } from '../db/db.ts'
import { formatLong, todayKey } from '../lib/dates.ts'
import { groupColor } from './groups.ts'
import { stepperDefaults } from './prefill.ts'
import { getSetting } from '../lib/settings.ts'
import { ChoiceInput, NextButton, ScaleInput, StepperInput } from './inputs.tsx'

type Answers = Checkin['answers']

interface Props {
  date: DateKey
  onClose: () => void
}

/**
 * Full-screen quiz: one question per screen, then a reflection screen, then a summary.
 * Screens are numbered: 0..n-1 = questions, n = reflection, n+1 = "saved" summary.
 */
export default function CheckIn({ date, onClose }: Props) {
  const [questions, setQuestions] = useState<Question[] | null>(null)
  const [answers, setAnswers] = useState<Answers>({})
  const [defaults, setDefaults] = useState<Record<string, number>>({})
  const [hints, setHints] = useState<Record<string, string>>({})
  const [win, setWin] = useState('')
  const [improve, setImprove] = useState('')
  const [screen, setScreen] = useState(0)
  const [dirty, setDirty] = useState(false)
  const existing = useRef<Checkin | undefined>(undefined)
  const advancing = useRef(false) // blocks double-taps from skipping a question

  // Load questions, any existing check-in for this date (editing), and stepper defaults.
  useEffect(() => {
    let cancelled = false
    ;(async () => {
      const [qs, prev, defs, protein, sleep] = await Promise.all([
        db.questions.orderBy('order').filter((q) => q.active).toArray(),
        db.checkins.get(date),
        stepperDefaults(date),
        getSetting('proteinTarget'),
        getSetting('sleepTarget'),
      ])
      if (cancelled) return
      existing.current = prev
      setQuestions(qs)
      setDefaults(defs)
      setHints({ protein: `Target ${protein} g`, sleepHours: `Target ${sleep} h` })
      setAnswers(prev?.answers ?? {})
      setWin(prev?.win ?? '')
      setImprove(prev?.improve ?? '')
    })()
    return () => {
      cancelled = true
    }
  }, [date])

  if (!questions) return <div className="fixed inset-0 z-20 bg-bg" />

  const n = questions.length
  const isSummary = screen === n + 1
  const isReflection = screen === n
  const q = questions[screen] as Question | undefined
  const group = q?.group ?? 'Reflection'

  const next = () => setScreen((s) => Math.min(s + 1, n))
  const back = () => setScreen((s) => Math.max(s - 1, 0))

  const answer = (id: string, value: string | number, advance: boolean) => {
    setAnswers((a) => ({ ...a, [id]: value }))
    setDirty(true)
    // Short pause so the tap visibly registers before the screen changes.
    if (advance && !advancing.current) {
      advancing.current = true
      setTimeout(() => {
        advancing.current = false
        next()
      }, 150)
    }
  }

  const close = () => {
    if (dirty && !isSummary && !confirm('Discard this check-in?')) return
    onClose()
  }

  const save = async () => {
    // Stepper questions the user skipped past with Next still count with their shown value.
    const final: Answers = { ...answers }
    for (const qq of questions) {
      if (qq.type === 'number' && final[qq.id] === undefined) final[qq.id] = defaults[qq.id] ?? 0
    }
    await db.checkins.put({
      date,
      answers: final,
      win: win.trim() || undefined,
      improve: improve.trim() || undefined,
      createdAt: existing.current?.createdAt ?? Date.now(),
    })
    setAnswers(final)
    setScreen(n + 1)
  }

  const dayLabel = date === todayKey() ? 'Today' : formatLong(date)

  return (
    <div
      className="fixed inset-0 z-20 flex flex-col bg-bg"
      style={{
        paddingTop: 'calc(env(safe-area-inset-top) + 0.75rem)',
        paddingBottom: 'calc(env(safe-area-inset-bottom) + 1rem)',
      }}
    >
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col px-4">
        {/* Header: back, progress, close */}
        {!isSummary && (
          <div className="flex items-center gap-2">
            <IconButton label="Back" onClick={back} disabled={screen === 0} path="M15 18l-6-6 6-6" />
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-2">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{ width: `${(screen / (n + 1)) * 100}%`, background: groupColor(group) }}
              />
            </div>
            <IconButton label="Close" onClick={close} path="M6 6l12 12M18 6L6 18" />
          </div>
        )}

        {/* Body */}
        {q && (
          <QuestionScreen
            key={q.id}
            q={{ ...q, hint: q.hint ?? hints[q.id] }}
            dayLabel={dayLabel}
            value={answers[q.id]}
            fallback={defaults[q.id] ?? 0}
            onAnswer={answer}
            onNext={next}
          />
        )}

        {isReflection && (
          <Screen group="Reflection" dayLabel={dayLabel} title="Anything to note?">
            <div className="flex flex-1 flex-col gap-4">
              <TextField label="One win" value={win} onChange={(v) => { setWin(v); setDirty(true) }} />
              <TextField label="One thing to do better" value={improve} onChange={(v) => { setImprove(v); setDirty(true) }} />
              <div className="mt-auto">
                <NextButton label="Save" onClick={save} />
              </div>
            </div>
          </Screen>
        )}

        {isSummary && (
          <Summary questions={questions} answers={answers} win={win} improve={improve} onDone={onClose} />
        )}
      </div>
    </div>
  )
}

function QuestionScreen({
  q,
  dayLabel,
  value,
  fallback,
  onAnswer,
  onNext,
}: {
  q: Question
  dayLabel: string
  value: string | number | undefined
  fallback: number
  onAnswer: (id: string, v: string | number, advance: boolean) => void
  onNext: () => void
}) {
  return (
    <Screen group={q.group} dayLabel={dayLabel} title={q.label} hint={q.hint}>
      {q.type === 'scale' && <ScaleInput value={value} onPick={(v) => onAnswer(q.id, v, true)} />}
      {q.type === 'choice' && (
        <ChoiceInput options={q.options ?? []} value={value} onPick={(v) => onAnswer(q.id, v, true)} />
      )}
      {q.type === 'number' && (
        <StepperInput
          q={q}
          value={typeof value === 'number' ? value : fallback}
          onChange={(v) => onAnswer(q.id, v, false)}
          onNext={onNext}
        />
      )}
      {q.type === 'text' && (
        <div className="flex flex-1 flex-col gap-4">
          <TextField label="" value={String(value ?? '')} onChange={(v) => onAnswer(q.id, v, false)} />
          <div className="mt-auto">
            <NextButton onClick={onNext} />
          </div>
        </div>
      )}
    </Screen>
  )
}

function Screen({
  group,
  dayLabel,
  title,
  hint,
  children,
}: {
  group: string
  dayLabel: string
  title: string
  hint?: string
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-1 flex-col pt-8">
      <div className="mb-2 flex items-baseline justify-between text-sm font-semibold uppercase tracking-wider">
        <span style={{ color: groupColor(group) }}>{group}</span>
        <span className="text-xs font-medium normal-case tracking-normal text-muted">{dayLabel}</span>
      </div>
      <h2 className="text-3xl font-bold leading-tight">{title}</h2>
      {hint && <p className="mt-2 text-muted">{hint}</p>}
      <div className="mt-10 flex flex-1 flex-col">{children}</div>
    </div>
  )
}

function TextField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="flex flex-col gap-2">
      {label && <span className="text-sm font-medium text-muted">{label}</span>}
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={3}
        placeholder="Optional"
        className="resize-none rounded-2xl border border-border bg-surface p-4 text-base outline-none focus:border-muted"
      />
    </label>
  )
}

function Summary({
  questions,
  answers,
  win,
  improve,
  onDone,
}: {
  questions: Question[]
  answers: Answers
  win: string
  improve: string
  onDone: () => void
}) {
  return (
    <div className="flex flex-1 flex-col overflow-y-auto pt-8">
      <div className="mb-6 flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-habits text-bg">
          <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth={3}
            strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M5 12l5 5L20 7" />
          </svg>
        </div>
        <h2 className="text-3xl font-bold">Check-in saved</h2>
      </div>
      <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-2 rounded-2xl border border-border bg-surface p-5 text-sm">
        {questions.map((q) => (
          <div key={q.id} className="contents">
            <dt className="text-muted">{q.label}</dt>
            <dd className="text-right font-medium capitalize">
              {answers[q.id] ?? '—'}
              {q.unit && answers[q.id] !== undefined && <span className="normal-case"> {q.unit}</span>}
            </dd>
          </div>
        ))}
      </dl>
      {(win.trim() || improve.trim()) && (
        <div className="mt-4 space-y-3 rounded-2xl border border-border bg-surface p-5 text-sm">
          {win.trim() && <p><span className="text-muted">Win: </span>{win.trim()}</p>}
          {improve.trim() && <p><span className="text-muted">Better: </span>{improve.trim()}</p>}
        </div>
      )}
      <div className="mt-auto pt-6">
        <NextButton label="Done" onClick={onDone} />
      </div>
    </div>
  )
}

function IconButton({
  label,
  onClick,
  path,
  disabled,
}: {
  label: string
  onClick: () => void
  path: string
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className="flex h-11 w-11 items-center justify-center rounded-full text-muted active:bg-surface-2 disabled:opacity-0"
    >
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={2}
        strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d={path} />
      </svg>
    </button>
  )
}
