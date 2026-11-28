import { useEffect, useState } from 'react'
import Page, { ComingSoon } from '../components/Page.tsx'
import { db } from '../db/db.ts'

/** Phase 1: shows that the database opens and whether storage is persistent. */
export default function Settings() {
  const [dbOk, setDbOk] = useState<boolean | null>(null)
  const [persisted, setPersisted] = useState<boolean | null>(null)

  useEffect(() => {
    db.open().then(() => setDbOk(true), () => setDbOk(false))
    navigator.storage?.persisted?.().then(setPersisted)
  }, [])

  const label = (v: boolean | null) => (v === null ? '…' : v ? 'Yes' : 'No')

  return (
    <Page title="Settings">
      <section className="mb-4 rounded-2xl border border-border bg-surface p-5">
        <h2 className="mb-3 font-semibold">Storage</h2>
        <dl className="grid grid-cols-[1fr_auto] gap-y-2 text-sm">
          <dt className="text-muted">Database ready</dt>
          <dd>{label(dbOk)}</dd>
          <dt className="text-muted">Persistent storage</dt>
          <dd>{label(persisted)}</dd>
        </dl>
      </section>
      <ComingSoon phase={3} accent="var(--color-projects)" />
    </Page>
  )
}
