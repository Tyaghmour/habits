import { db } from '../db/db.ts'
import { todayKey } from './dates.ts'
import { setSetting } from './settings.ts'

const TABLES = [
  'checkins',
  'questions',
  'weights',
  'sessions',
  'workouts',
  'habits',
  'habitLogs',
  'weeklyReviews',
  'settings',
] as const

export const BACKUP_REMINDER_DAYS = 14

interface BackupFile {
  app: 'habits'
  version: 1
  exportedAt: string
  data: Record<string, unknown[]>
}

/**
 * Save every table to a JSON file. On phones this opens the share sheet
 * (save to Files / Drive / send to yourself); on desktop it downloads.
 * Returns false if the user cancelled.
 */
export async function exportBackup(): Promise<boolean> {
  const data: Record<string, unknown[]> = {}
  for (const t of TABLES) data[t] = await db.table(t).toArray()
  const payload: BackupFile = { app: 'habits', version: 1, exportedAt: new Date().toISOString(), data }

  const name = `habits-backup-${todayKey()}.json`
  const file = new File([JSON.stringify(payload)], name, { type: 'application/json' })

  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: name })
    } catch (e) {
      if ((e as Error).name === 'AbortError') return false
      throw e
    }
  } else {
    const url = URL.createObjectURL(file)
    const a = document.createElement('a')
    a.href = url
    a.download = name
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  await setSetting('lastBackup', Date.now())
  return true
}

/** Replace all data with the contents of a backup file (all-or-nothing transaction). */
export async function importBackup(file: File): Promise<void> {
  let payload: BackupFile
  try {
    payload = JSON.parse(await file.text())
  } catch {
    throw new Error('That file is not valid JSON.')
  }
  if (payload?.app !== 'habits' || typeof payload.data !== 'object') {
    throw new Error('That file is not a Habits backup.')
  }
  await db.transaction('rw', db.tables, async () => {
    for (const t of TABLES) {
      const rows = payload.data[t]
      if (!Array.isArray(rows)) continue
      await db.table(t).clear()
      await db.table(t).bulkAdd(rows)
    }
  })
}

/** Days since the last backup, or since first use if never backed up (null = no data yet). */
export async function daysSinceBackup(lastBackup: number | null): Promise<number | null> {
  let since = lastBackup
  if (since === null) {
    const first = await db.checkins.orderBy('date').first()
    if (!first) return null
    since = first.createdAt
  }
  return Math.floor((Date.now() - since) / 86400000)
}
