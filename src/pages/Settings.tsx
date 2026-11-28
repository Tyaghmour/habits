import { useEffect, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import HabitForm from '../components/HabitForm.tsx'
import Page from '../components/Page.tsx'
import { Button, Card, CardTitle, Chip, ICONS, IconButton, SmallStepper, inputClass } from '../components/ui.tsx'
import { db, type Habit, type Question } from '../db/db.ts'
import { BACKUP_REMINDER_DAYS, daysSinceBackup, exportBackup, importBackup } from '../lib/backup.ts'
import { importHevyCsv } from '../lib/hevy.ts'
import { setSetting, useSetting } from '../lib/settings.ts'
import { groupColor } from '../checkin/groups.ts'

export default function Settings() {
  return (
    <Page title="Settings">
      <div className="flex flex-col gap-4">
        <BackupCard />
        <HevyCard />
        <TargetsCard />
        <ListCard title="Courses" settingKey="courses" color="var(--color-school)" placeholder="e.g. Calculus" />
        <ListCard title="Projects" settingKey="projects" color="var(--color-projects)" placeholder="e.g. Habit app" />
        <HabitsCard />
        <QuestionsCard />
        <StorageCard />
      </div>
    </Page>
  )
}

/** A button that opens the phone's file picker. */
function FileButton({
  accept,
  onFile,
  children,
  variant = 'secondary',
}: {
  accept: string
  onFile: (f: File) => void
  children: React.ReactNode
  variant?: 'primary' | 'secondary'
}) {
  const ref = useRef<HTMLInputElement>(null)
  return (
    <>
      <input
        ref={ref}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0]
          e.target.value = '' // allow picking the same file again
          if (f) onFile(f)
        }}
      />
      <Button variant={variant} className="w-full" onClick={() => ref.current?.click()}>
        {children}
      </Button>
    </>
  )
}

// ---------------- Backup ----------------

function BackupCard() {
  const lastBackup = useSetting('lastBackup')
  const days = useLiveQuery(() => daysSinceBackup(lastBackup), [lastBackup])
  const [msg, setMsg] = useState<string | null>(null)
  const overdue = days !== null && days !== undefined && days >= BACKUP_REMINDER_DAYS

  const doExport = async () => {
    try {
      if (await exportBackup()) setMsg('Backup saved.')
    } catch (e) {
      setMsg(`Export failed: ${(e as Error).message}`)
    }
  }
  const doImport = async (f: File) => {
    if (!confirm('Replace ALL data on this phone with this backup?')) return
    try {
      await importBackup(f)
      setMsg('Backup restored.')
    } catch (e) {
      setMsg((e as Error).message)
    }
  }

  return (
    <Card>
      <CardTitle>Backup</CardTitle>
      <p className={`mb-4 text-sm ${overdue ? 'text-fitness' : 'text-muted'}`}>
        {lastBackup
          ? `Last backup ${new Date(lastBackup).toLocaleDateString()} (${days ?? 0} days ago).`
          : 'Never backed up.'}
        {overdue && ' Time for a new one: your data only lives on this phone.'}
      </p>
      <div className="flex flex-col gap-2">
        <Button className="w-full" onClick={doExport}>
          Export backup (JSON)
        </Button>
        <FileButton accept="application/json,.json" onFile={doImport}>
          Restore from backup
        </FileButton>
      </div>
      {msg && <p className="mt-3 text-sm text-muted">{msg}</p>}
    </Card>
  )
}

// ---------------- Hevy ----------------

function HevyCard() {
  const count = useLiveQuery(() => db.workouts.count(), [])
  const [msg, setMsg] = useState<string | null>(null)
  const run = async (f: File) => {
    try {
      const r = await importHevyCsv(f)
      setMsg(
        `Imported ${r.added} workout${r.added === 1 ? '' : 's'}` +
          (r.skipped ? `, skipped ${r.skipped} already imported` : '') +
          (r.badRows ? `, ignored ${r.badRows} unreadable rows` : '') +
          '.',
      )
    } catch (e) {
      setMsg((e as Error).message)
    }
  }
  return (
    <Card>
      <CardTitle color="var(--color-fitness)">Hevy import</CardTitle>
      <p className="mb-4 text-sm text-muted">
        In Hevy: Profile → Settings → Export &amp; import data → Export workouts. Then pick the CSV here. Already-imported
        workouts are skipped. {count ? `${count} workouts stored.` : ''}
      </p>
      <FileButton accept=".csv,text/csv" onFile={run}>
        Import Hevy CSV
      </FileButton>
      {msg && <p className="mt-3 text-sm text-muted">{msg}</p>}
    </Card>
  )
}

// ---------------- Targets ----------------

function TargetsCard() {
  const protein = useSetting('proteinTarget')
  const sleep = useSetting('sleepTarget')
  return (
    <Card>
      <CardTitle>Targets</CardTitle>
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <span>Protein</span>
          <SmallStepper value={protein} step={5} min={0} unit="g" onChange={(v) => setSetting('proteinTarget', v)} />
        </div>
        <div className="flex items-center justify-between">
          <span>Sleep</span>
          <SmallStepper value={sleep} step={0.5} min={4} max={12} unit="h" onChange={(v) => setSetting('sleepTarget', v)} />
        </div>
      </div>
    </Card>
  )
}

// ---------------- Courses / projects ----------------

function ListCard({
  title,
  settingKey,
  color,
  placeholder,
}: {
  title: string
  settingKey: 'courses' | 'projects'
  color: string
  placeholder: string
}) {
  const items = useSetting(settingKey)
  const [draft, setDraft] = useState('')
  const add = () => {
    const v = draft.trim()
    if (v && !items.includes(v)) setSetting(settingKey, [...items, v])
    setDraft('')
  }
  return (
    <Card>
      <CardTitle color={color}>{title}</CardTitle>
      {items.length > 0 && (
        <ul className="mb-3 flex flex-wrap gap-2">
          {items.map((it) => (
            <li key={it} className="flex min-h-11 items-center gap-1 rounded-full bg-surface-2 pl-4">
              <span className="text-sm">{it}</span>
              <IconButton
                label={`Remove ${it}`}
                path={ICONS.close}
                onClick={() => setSetting(settingKey, items.filter((x) => x !== it))}
              />
            </li>
          ))}
        </ul>
      )}
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          add()
        }}
      >
        <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={placeholder} className={inputClass} />
        <button type="submit" className="min-h-12 shrink-0 rounded-xl bg-surface-2 px-4 font-semibold disabled:opacity-40" disabled={!draft.trim()}>
          Add
        </button>
      </form>
    </Card>
  )
}

// ---------------- Habits ----------------

function HabitsCard() {
  const habits = useLiveQuery(() => db.habits.orderBy('order').toArray(), [])
  const [editing, setEditing] = useState<Habit | 'new' | null>(null)
  if (!habits) return null
  const active = habits.filter((h) => !h.archived)
  const archived = habits.filter((h) => h.archived)

  const move = async (i: number, dir: -1 | 1) => {
    const a = active[i]
    const b = active[i + dir]
    if (!a || !b) return
    await db.habits.bulkPut([
      { ...a, order: b.order },
      { ...b, order: a.order },
    ])
  }

  return (
    <Card>
      <CardTitle color="var(--color-habits)" right={<Button variant="secondary" className="min-h-11 px-4 text-sm" onClick={() => setEditing('new')}>+ Add</Button>}>
        Habits
      </CardTitle>
      {active.length === 0 && <p className="text-sm text-muted">No habits yet.</p>}
      <ul className="divide-y divide-border">
        {active.map((h, i) => (
          <li key={h.id} className="flex items-center gap-1">
            <button type="button" className="min-h-12 flex-1 truncate text-left" onClick={() => setEditing(h)}>
              {h.name}
            </button>
            <IconButton label="Move up" path={ICONS.up} disabled={i === 0} onClick={() => move(i, -1)} />
            <IconButton label="Move down" path={ICONS.down} disabled={i === active.length - 1} onClick={() => move(i, 1)} />
          </li>
        ))}
      </ul>
      {archived.length > 0 && (
        <>
          <p className="mt-4 mb-1 text-sm text-muted">Archived</p>
          <ul>
            {archived.map((h) => (
              <li key={h.id}>
                <button type="button" className="min-h-11 w-full truncate text-left text-muted" onClick={() => setEditing(h)}>
                  {h.name}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      <HabitForm
        open={editing !== null}
        habit={editing === 'new' || editing === null ? undefined : editing}
        onClose={() => setEditing(null)}
      />
    </Card>
  )
}

// ---------------- Check-in questions ----------------

const NEW_TYPES = [
  { id: 'scale', label: '1–10' },
  { id: 'yesno', label: 'Yes / no' },
  { id: 'hours', label: 'Hours' },
] as const
const GROUPS = ['Ratings', 'Body', 'Mind and time']

function QuestionsCard() {
  const qs = useLiveQuery(() => db.questions.orderBy('order').toArray(), [])
  const [label, setLabel] = useState('')
  const [type, setType] = useState<(typeof NEW_TYPES)[number]['id']>('yesno')
  const [group, setGroup] = useState(GROUPS[1])
  if (!qs) return null

  const move = async (i: number, dir: -1 | 1) => {
    const a = qs[i]
    const b = qs[i + dir]
    if (!a || !b) return
    await db.questions.bulkPut([
      { ...a, order: b.order },
      { ...b, order: a.order },
    ])
  }

  const add = async () => {
    const text = label.trim()
    if (!text) return
    const base = { id: `custom-${Date.now()}`, label: text, group, order: (qs.at(-1)?.order ?? 0) + 1, active: true }
    const q: Question =
      type === 'scale'
        ? { ...base, type: 'scale' }
        : type === 'yesno'
          ? { ...base, type: 'choice', options: ['yes', 'no'] }
          : { ...base, type: 'number', step: 0.5, min: 0, max: 16, unit: 'h' }
    await db.questions.add(q)
    setLabel('')
  }

  return (
    <Card>
      <CardTitle>Check-in questions</CardTitle>
      <p className="mb-3 text-sm text-muted">Rename, reorder or switch off. History is kept when you rename.</p>
      <ul className="flex flex-col gap-2">
        {qs.map((q, i) => (
          <QuestionRow
            key={q.id}
            q={q}
            first={i === 0}
            last={i === qs.length - 1}
            onMove={(d) => move(i, d)}
          />
        ))}
      </ul>

      <div className="mt-5 border-t border-border pt-4">
        <p className="mb-2 font-medium">Add a question</p>
        <input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="e.g. Meditated?" className={inputClass} />
        <div className="mt-3 flex flex-wrap gap-2">
          {NEW_TYPES.map((t) => (
            <Chip key={t.id} active={type === t.id} onClick={() => setType(t.id)}>
              {t.label}
            </Chip>
          ))}
        </div>
        <div className="mt-2 flex flex-wrap gap-2">
          {GROUPS.map((g) => (
            <Chip key={g} active={group === g} color={groupColor(g)} onClick={() => setGroup(g)}>
              {g}
            </Chip>
          ))}
        </div>
        <Button className="mt-3 w-full" onClick={add} disabled={!label.trim()}>
          Add question
        </Button>
      </div>
    </Card>
  )
}

function QuestionRow({ q, first, last, onMove }: { q: Question; first: boolean; last: boolean; onMove: (d: -1 | 1) => void }) {
  const [text, setText] = useState(q.label)
  useEffect(() => setText(q.label), [q.label])
  const commit = () => {
    const t = text.trim()
    if (t && t !== q.label) db.questions.update(q.id, { label: t })
    else setText(q.label)
  }
  return (
    <li className={`rounded-xl bg-surface-2 p-2 ${q.active ? '' : 'opacity-50'}`}>
      <div className="flex items-center gap-1">
        <span className="ml-1 h-2 w-2 shrink-0 rounded-full" style={{ background: groupColor(q.group) }} />
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
          className="min-h-11 min-w-0 flex-1 bg-transparent px-2 text-sm outline-none"
          aria-label="Question text"
        />
        <IconButton label="Move up" path={ICONS.up} disabled={first} onClick={() => onMove(-1)} />
        <IconButton label="Move down" path={ICONS.down} disabled={last} onClick={() => onMove(1)} />
        <button
          type="button"
          role="switch"
          aria-checked={q.active}
          aria-label={q.active ? 'Switch off' : 'Switch on'}
          onClick={() => db.questions.update(q.id, { active: !q.active })}
          className={`relative h-7 w-12 shrink-0 rounded-full transition ${q.active ? 'bg-habits' : 'bg-border'}`}
        >
          <span className={`absolute top-1 h-5 w-5 rounded-full bg-text transition-all ${q.active ? 'left-6' : 'left-1'}`} />
        </button>
      </div>
    </li>
  )
}

// ---------------- Storage ----------------

function StorageCard() {
  const [persisted, setPersisted] = useState<boolean | null>(null)
  const [usage, setUsage] = useState<string | null>(null)
  useEffect(() => {
    navigator.storage?.persisted?.().then(setPersisted)
    navigator.storage?.estimate?.().then((e) => e.usage !== undefined && setUsage(`${(e.usage / 1024 / 1024).toFixed(1)} MB`))
  }, [])
  return (
    <Card>
      <CardTitle>Storage</CardTitle>
      <dl className="grid grid-cols-[1fr_auto] gap-y-2 text-sm">
        <dt className="text-muted">Persistent storage</dt>
        <dd>{persisted === null ? '…' : persisted ? 'Yes' : 'No (back up regularly)'}</dd>
        <dt className="text-muted">Used</dt>
        <dd>{usage ?? '…'}</dd>
      </dl>
    </Card>
  )
}
