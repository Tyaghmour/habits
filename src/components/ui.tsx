import { useEffect, type ReactNode } from 'react'

/** Shared building blocks so every screen has the same look and 44px+ tap targets. */

export function Card({ children, className = '', id }: { children: ReactNode; className?: string; id?: string }) {
  return (
    <section id={id} className={`scroll-mt-6 rounded-2xl border border-border bg-surface p-5 ${className}`}>
      {children}
    </section>
  )
}

export function CardTitle({ children, color, right }: { children: ReactNode; color?: string; right?: ReactNode }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3">
      <h2 className="flex items-center gap-2 text-lg font-semibold">
        {color && <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: color }} />}
        {children}
      </h2>
      {right}
    </div>
  )
}

export function Chip({
  active,
  onClick,
  children,
  color = 'var(--color-text)',
}: {
  active?: boolean
  onClick: () => void
  children: ReactNode
  color?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="min-h-11 rounded-full px-4 text-sm font-medium transition active:scale-95"
      style={active ? { background: color, color: 'var(--color-bg)' } : { background: 'var(--color-surface-2)' }}
    >
      {children}
    </button>
  )
}

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost'
const VARIANTS: Record<Variant, string> = {
  primary: 'bg-text text-bg',
  secondary: 'bg-surface-2 text-text',
  danger: 'bg-red-500/15 text-red-400',
  ghost: 'text-muted active:bg-surface-2',
}

export function Button({
  children,
  onClick,
  variant = 'primary',
  className = '',
  disabled,
  style,
}: {
  children: ReactNode
  onClick?: () => void
  variant?: Variant
  className?: string
  disabled?: boolean
  style?: React.CSSProperties
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      style={style}
      className={`min-h-12 rounded-2xl px-5 font-semibold transition active:scale-[0.98] disabled:opacity-40 ${VARIANTS[variant]} ${className}`}
    >
      {children}
    </button>
  )
}

/** Compact −/+ control for settings and goal targets. */
export function SmallStepper({
  value,
  onChange,
  step = 1,
  min = 0,
  max = Infinity,
  unit,
}: {
  value: number
  onChange: (v: number) => void
  step?: number
  min?: number
  max?: number
  unit?: string
}) {
  const btn = 'h-11 w-11 rounded-full bg-surface-2 text-xl transition active:scale-95 disabled:opacity-30'
  const round = (v: number) => Math.round(v * 100) / 100
  return (
    <div className="flex items-center gap-3">
      <button type="button" className={btn} aria-label="Less" disabled={value <= min}
        onClick={() => onChange(round(Math.max(min, value - step)))}>
        −
      </button>
      <span className="min-w-16 text-center font-semibold tabular-nums">
        {value}
        {unit && <span className="ml-1 text-sm font-normal text-muted">{unit}</span>}
      </span>
      <button type="button" className={btn} aria-label="More" disabled={value >= max}
        onClick={() => onChange(round(Math.min(max, value + step)))}>
        +
      </button>
    </div>
  )
}

export function IconButton({
  label,
  onClick,
  path,
  disabled,
  className = '',
}: {
  label: string
  onClick: () => void
  path: string
  disabled?: boolean
  className?: string
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-muted active:bg-surface-2 disabled:opacity-0 ${className}`}
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2}
        strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d={path} />
      </svg>
    </button>
  )
}

export const ICONS = {
  close: 'M6 6l12 12M18 6L6 18',
  back: 'M15 18l-6-6 6-6',
  up: 'M18 15l-6-6-6 6',
  down: 'M6 9l6 6 6-6',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
  trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
}

/** Bottom sheet dialog. */
export function Sheet({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
}) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null
  return (
    <div className="fixed inset-0 z-30 flex items-end justify-center bg-black/60" onClick={onClose}>
      <div
        role="dialog"
        aria-label={title}
        className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-t-3xl border-t border-border bg-surface p-5"
        style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 1.25rem)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-bold">{title}</h2>
          <IconButton label="Close" onClick={onClose} path={ICONS.close} />
        </div>
        {children}
      </div>
    </div>
  )
}

/** Thin progress meter (0..1). */
export function Meter({ value, color }: { value: number; color: string }) {
  return (
    <div className="h-2 overflow-hidden rounded-full bg-surface-2">
      <div
        className="h-full rounded-full transition-all"
        style={{ width: `${Math.min(1, Math.max(0, value)) * 100}%`, background: color }}
      />
    </div>
  )
}

export const inputClass =
  'min-h-12 w-full rounded-xl border border-border bg-surface-2 px-4 text-base outline-none focus:border-muted'
