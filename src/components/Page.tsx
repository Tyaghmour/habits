import type { ReactNode } from 'react'

/** Shared page wrapper: title + scrollable content, padded above the tab bar. */
export default function Page({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <main
      className="mx-auto max-w-md px-4 pb-24"
      style={{ paddingTop: 'calc(env(safe-area-inset-top) + 1.5rem)' }}
    >
      <h1 className="mb-6 text-3xl font-bold tracking-tight">{title}</h1>
      {children}
    </main>
  )
}

/** Placeholder card for screens that are built in later phases. */
export function ComingSoon({ phase, accent }: { phase: number; accent: string }) {
  return (
    <div className="rounded-2xl border border-border bg-surface p-5">
      <div className="mb-2 h-1 w-10 rounded-full" style={{ background: accent }} />
      <p className="text-muted">Coming in phase {phase}.</p>
    </div>
  )
}
