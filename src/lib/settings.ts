import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db.ts'

/** Every setting the app knows about, with its type. */
export interface SettingsShape {
  proteinTarget: number // grams per day
  sleepTarget: number // hours per night
  courses: string[]
  projects: string[]
  lastBackup: number | null // epoch ms
}

export const SETTING_DEFAULTS: SettingsShape = {
  proteinTarget: 150,
  sleepTarget: 8,
  courses: [],
  projects: [],
  lastBackup: null,
}

export type SettingKey = keyof SettingsShape

// `K extends SettingKey` + `SettingsShape[K]` ties the value type to the key:
// getSetting('courses') is typed string[], getSetting('sleepTarget') is number.
export async function getSetting<K extends SettingKey>(key: K): Promise<SettingsShape[K]> {
  const row = await db.settings.get(key)
  return (row?.value ?? SETTING_DEFAULTS[key]) as SettingsShape[K]
}

export function setSetting<K extends SettingKey>(key: K, value: SettingsShape[K]) {
  return db.settings.put({ key, value })
}

/** Live setting value; re-renders when it changes anywhere in the app. */
export function useSetting<K extends SettingKey>(key: K): SettingsShape[K] {
  return useLiveQuery(() => getSetting(key), [key]) ?? SETTING_DEFAULTS[key]
}
