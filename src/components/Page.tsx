import type { ReactNode } from 'react'

/** Shared page wrapper: title (+ optional action on the right) and content, padded above the tab bar. */
export default function Page({ title, right, children }: { title: string; right?: ReactNode; children?: ReactNode }) {
  return (
    <main
      className="mx-auto max-w-md px-4 pb-28"
      style={{ paddingTop: 'calc(env(safe-area-inset-top) + 1.5rem)' }}
    >
      <div className="mb-6 flex items-center justify-between gap-3">
        <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
        {right}
      </div>
      {children}
    </main>
  )
}
