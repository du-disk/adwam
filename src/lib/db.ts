import Dexie, { type EntityTable } from 'dexie'
import type { ContentItem } from '../content/types'
import type { SurahText } from './quran'

/** Rows that sync to Supabase carry these fields. */
export interface Synced {
  id: string
  updated_at: string
  deleted?: boolean
  dirty?: 0 | 1
}

export interface PrayerLog extends Synced {
  date: string // YYYY-MM-DD
  key: string // subuh..isya, rawatib-*, dhuha, witir
  done: boolean
}

export interface LessonProgress extends Synced {
  lesson_id: string
  done: boolean
  score: number // 0..100 from the quiz
  completed_at: string | null
}

export interface DayActivity extends Synced {
  date: string
  learn_minutes: number
  lessons: number
  ayat: number
  dzikir_bada: number // number of completed ba'da sholat dzikir sessions
  dzikir_pagi: boolean
  dzikir_petang: boolean
}

export type SedekahCategory = 'masjid' | 'yatim' | 'keluarga' | 'umum'

export interface Sedekah extends Synced {
  date: string
  amount: number
  category: SedekahCategory
  note: string
}

export type KurbanAnimal = 'kambing' | 'domba' | 'sapi-1-7' | 'sapi'

export interface KurbanPlan extends Synced {
  animal: KurbanAnimal
  target: number
  eid_date: string
}

export interface KurbanDeposit extends Synced {
  date: string
  amount: number
  note: string
}

export interface ReadAyah {
  number: number // global ayah number
  date: string
}

export interface Recording {
  id: string // lessonId:unitIndex
  blob: Blob
  created_at: string
}

export interface Meta {
  key: string
  value: unknown
}

export class AdwamDB extends Dexie {
  surahs!: EntityTable<SurahText, 'number'>
  content!: EntityTable<ContentItem, 'id'>
  prayer_log!: EntityTable<PrayerLog, 'id'>
  lesson_progress!: EntityTable<LessonProgress, 'id'>
  activity!: EntityTable<DayActivity, 'id'>
  sedekah!: EntityTable<Sedekah, 'id'>
  kurban_plan!: EntityTable<KurbanPlan, 'id'>
  kurban_deposit!: EntityTable<KurbanDeposit, 'id'>
  read_ayah!: EntityTable<ReadAyah, 'number'>
  recordings!: EntityTable<Recording, 'id'>
  meta!: EntityTable<Meta, 'key'>

  constructor(name = 'adwam') {
    super(name)
    this.version(1).stores({
      surahs: 'number',
      content: 'id, kind, group, status',
      prayer_log: 'id, date, dirty',
      lesson_progress: 'id, lesson_id, dirty',
      activity: 'id, date, dirty',
      sedekah: 'id, date, dirty',
      kurban_plan: 'id, dirty',
      kurban_deposit: 'id, date, dirty',
      read_ayah: 'number, date',
      recordings: 'id',
      meta: 'key',
    })
  }
}

export const db = new AdwamDB()

export const SYNCED_TABLES = ['prayer_log', 'lesson_progress', 'activity', 'sedekah', 'kurban_plan', 'kurban_deposit'] as const
export type SyncedTable = (typeof SYNCED_TABLES)[number]

export function nowIso() {
  return new Date().toISOString()
}

export function uid() {
  return crypto.randomUUID()
}

/** Local calendar date, YYYY-MM-DD. */
export function today(d = new Date()) {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** Upsert a synced row and mark it dirty so the sync loop pushes it. */
export async function save<T extends Synced>(table: EntityTable<T, 'id'>, row: Omit<T, 'updated_at' | 'dirty'> & Partial<Synced>) {
  const full = { ...row, updated_at: nowIso(), dirty: 1 } as unknown as T
  await table.put(full)
  return full
}

export async function softDelete<T extends Synced>(table: EntityTable<T, 'id'>, id: string) {
  const row = await table.get(id as never)
  if (row) await table.put({ ...row, deleted: true, dirty: 1, updated_at: nowIso() })
}

export async function getMeta<T>(key: string, fallback: T): Promise<T> {
  const m = await db.meta.get(key)
  return (m?.value as T) ?? fallback
}

export async function setMeta(key: string, value: unknown) {
  await db.meta.put({ key, value })
}
