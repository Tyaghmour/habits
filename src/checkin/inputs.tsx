import type { Question } from '../db/db.ts'

type Value = string | number | undefined

/** 1–10 grid. Tapping a number answers and advances. */
export function ScaleInput({ value, onPick }: { value: Value; onPick: (v: number) => void }) {
  return (
    <div className="grid grid-cols-5 gap-3">
      {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
        <button
          key={n}
          type="button"
          onClick={() => onPick(n)}
          className={`aspect-square rounded-2xl text-2xl font-semibold transition active:scale-95 ${
            value === n ? 'bg-text text-bg' : 'bg-surface-2 text-text'
          }`}
        >
          {n}
        </button>
      ))}
    </div>
  )
}

/** Vertical list of big option buttons. */
export function ChoiceInput({
  options,
  value,
  onPick,
}: {
  options: string[]
  value: Value
  onPick: (v: string) => void
}) {
  return (
    <div className="flex flex-col gap-3">
      {options.map((o) => (
        <button
          key={o}
          type="button"
          onClick={() => onPick(o)}
          className={`min-h-16 rounded-2xl px-5 text-left text-lg font-medium capitalize transition active:scale-[0.98] ${
            value === o ? 'bg-text text-bg' : 'bg-surface-2 text-text'
          }`}
        >
          {o}
        </button>
      ))}
    </div>
  )
}

/** Big −/+ stepper with a Next button (numbers don't auto-advance). */
export function StepperInput({
  q,
  value,
  onChange,
  onNext,
}: {
  q: Question
  value: number
  onChange: (v: number) => void
  onNext: () => void
}) {
  const step = q.step ?? 1
  const clamp = (v: number) => Math.min(q.max ?? Infinity, Math.max(q.min ?? 0, v))
  const btn =
    'h-20 w-20 rounded-full bg-surface-2 text-4xl font-light transition active:scale-95 disabled:opacity-30'
  return (
    <div className="flex flex-col items-center gap-10">
      <div className="flex items-center gap-6">
        <button type="button" className={btn} aria-label="Less"
          disabled={value <= (q.min ?? 0)} onClick={() => onChange(clamp(value - step))}>
          −
        </button>
        <div className="w-28 text-center text-5xl font-bold tabular-nums">
          {value}
          {q.unit && <span className="ml-1 text-2xl font-medium text-muted">{q.unit}</span>}
        </div>
        <button type="button" className={btn} aria-label="More"
          disabled={value >= (q.max ?? Infinity)} onClick={() => onChange(clamp(value + step))}>
          +
        </button>
      </div>
      <NextButton onClick={onNext} />
    </div>
  )
}

export function NextButton({ onClick, label = 'Next' }: { onClick: () => void; label?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="min-h-14 w-full rounded-2xl bg-text text-lg font-semibold text-bg transition active:scale-[0.98]"
    >
      {label}
    </button>
  )
}
