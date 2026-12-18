/**
 * Fasting days: which sunnah fasts fall on a date, which days are forbidden, and Ramadhan.
 * Hijri dates come from Umm al-Qura (Intl) shifted by the user's offset, because the official
 * Indonesian dates (sidang isbat) can differ by a day. The civil date is used: the hijri day
 * really starts at Maghrib, but a fast belongs to the daytime of the civil date.
 */
import { toHijri, type HijriDate } from './hijri'

export type FastKind = 'ramadhan' | 'senin' | 'kamis' | 'bidh' | 'arafah' | 'tasua' | 'asyura' | 'syawal'
export type ForbidKind = 'idulfitri' | 'iduladha' | 'tasyrik'

export const FAST_LABEL: Record<FastKind, string> = {
  ramadhan: 'Puasa Ramadhan',
  senin: 'Puasa Senin',
  kamis: 'Puasa Kamis',
  bidh: 'Ayyamul Bidh',
  arafah: 'Puasa Arafah',
  tasua: "Puasa Tasu'a",
  asyura: 'Puasa Asyura',
  syawal: 'Puasa Syawal',
}

export const FORBID_LABEL: Record<ForbidKind, string> = {
  idulfitri: 'Idul Fitri',
  iduladha: 'Idul Adha',
  tasyrik: 'Hari Tasyrik',
}

/** Calendar colour per kind (calm palette). */
export const FAST_COLOR: Record<FastKind, string> = {
  ramadhan: '#2F6F5A',
  senin: '#8FB3A3',
  kamis: '#8FB3A3',
  bidh: '#C9A86A',
  arafah: '#B07A4F',
  tasua: '#6F7FA0',
  asyura: '#6F7FA0',
  syawal: '#7FA08A',
}

export const pad = (n: number) => String(n).padStart(2, '0')
/** Local date key YYYY-MM-DD. */
export const dayKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const fromKey = (k: string) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12) }
export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12)

export function hijriOf(d: Date, offset = 0): HijriDate {
  return toHijri(addDays(d, offset))
}

export interface DayInfo {
  key: string
  date: Date
  hijri: HijriDate
  kinds: FastKind[]
  forbid: ForbidKind | null
  /** Friday with no other reason to fast: fasting it alone is disliked. */
  fridayAlone: boolean
}

export function dayInfo(date: Date, offset = 0): DayInfo {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12)
  const h = hijriOf(d, offset), wd = d.getDay(), kinds: FastKind[] = []
  let forbid: ForbidKind | null = null
  if (h.month === 10 && h.day === 1) forbid = 'idulfitri'
  else if (h.month === 12 && h.day === 10) forbid = 'iduladha'
  else if (h.month === 12 && h.day >= 11 && h.day <= 13) forbid = 'tasyrik'
  if (!forbid) {
    if (h.month === 9) kinds.push('ramadhan')
    else {
      if (h.month === 12 && h.day === 9) kinds.push('arafah')
      if (h.month === 1 && h.day === 9) kinds.push('tasua')
      if (h.month === 1 && h.day === 10) kinds.push('asyura')
      if (h.month === 10 && h.day >= 2) kinds.push('syawal')
      if (h.day >= 13 && h.day <= 15) kinds.push('bidh')
      if (wd === 1) kinds.push('senin')
      if (wd === 4) kinds.push('kamis')
    }
  }
  return { key: dayKey(d), date: d, hijri: h, kinds, forbid, fridayAlone: wd === 5 && !kinds.length && !forbid }
}

/** The kind shown first for a day (the most specific one). */
export function mainKind(kinds: FastKind[]): FastKind | null {
  const order: FastKind[] = ['ramadhan', 'arafah', 'asyura', 'tasua', 'syawal', 'bidh', 'senin', 'kamis']
  return order.find((k) => kinds.includes(k)) || null
}

/** Six weeks (Monday first) covering the month of `ref`. */
export function monthGrid(year: number, month: number, offset = 0): (DayInfo | null)[] {
  const first = new Date(year, month, 1, 12), lead = (first.getDay() + 6) % 7
  const days = new Date(year, month + 1, 0).getDate(), cells: (DayInfo | null)[] = []
  for (let i = 0; i < lead; i++) cells.push(null)
  for (let d = 1; d <= days; d++) cells.push(dayInfo(new Date(year, month, d, 12), offset))
  while (cells.length % 7) cells.push(null)
  return cells
}

/** First day of the coming (or current) Ramadhan, with the user's offset, and its length (29 or 30). */
export function ramadhanSpan(from: Date, offset = 0): { start: Date; days: number; inRamadhan: boolean; dayNo: number } {
  let d = new Date(from.getFullYear(), from.getMonth(), from.getDate(), 12)
  const h0 = hijriOf(d, offset)
  if (h0.month === 9) d = addDays(d, -(h0.day - 1))
  else for (let i = 0; i < 400 && !(hijriOf(d, offset).month === 9 && hijriOf(d, offset).day === 1); i++) d = addDays(d, 1)
  let n = 0
  while (n < 31 && hijriOf(addDays(d, n), offset).month === 9) n++
  const today = new Date(from.getFullYear(), from.getMonth(), from.getDate(), 12)
  const dayNo = Math.round((today.getTime() - d.getTime()) / 86400000) + 1
  return { start: d, days: n || 30, inRamadhan: h0.month === 9, dayNo }
}

/** Number of completed fasts in the last `days` days (sunnah fasts are not daily, so no day streak). */
export function fastsInLast(done: Record<string, unknown>, today: Date, days = 30): number {
  let n = 0
  for (let i = 0; i < days; i++) if (done[dayKey(addDays(today, -i))]) n++
  return n
}
