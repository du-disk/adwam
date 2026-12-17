import type { DayActivity, KurbanAnimal } from './db'
import { today } from './db'

/** A day counts as active when the user learned or read Quran. */
export function isActive(a?: Pick<DayActivity, 'learn_minutes' | 'lessons' | 'ayat'>) {
  return !!a && (a.learn_minutes > 0 || a.lessons > 0 || a.ayat > 0)
}

export interface Streak {
  current: number
  best: number
  /** days since last activity (0 = active today). Used for a gentle "welcome back". */
  away: number
}

export function computeStreak(days: Pick<DayActivity, 'date' | 'learn_minutes' | 'lessons' | 'ayat'>[], now = new Date()): Streak {
  const active = new Set(days.filter(isActive).map((d) => d.date))
  if (active.size === 0) return { current: 0, best: 0, away: Infinity }
  const sorted = [...active].sort()
  let best = 0
  let run = 0
  let prev: Date | null = null
  for (const s of sorted) {
    const d = new Date(s + 'T12:00:00')
    run = prev && Math.round((d.getTime() - prev.getTime()) / 86_400_000) === 1 ? run + 1 : 1
    best = Math.max(best, run)
    prev = d
  }
  const cursor = new Date(now)
  cursor.setHours(12, 0, 0, 0)
  let away = 0
  while (!active.has(today(cursor)) && away < 3650) {
    cursor.setDate(cursor.getDate() - 1)
    away++
  }
  let current = 0
  if (away <= 1) {
    while (active.has(today(cursor))) {
      current++
      cursor.setDate(cursor.getDate() - 1)
    }
  }
  return { current, best, away }
}

export const ANIMALS: Record<KurbanAnimal, { label: string; price: number; note: string }> = {
  kambing: { label: 'Kambing', price: 3_500_000, note: 'Untuk satu orang' },
  domba: { label: 'Domba', price: 3_000_000, note: 'Untuk satu orang' },
  'sapi-1-7': { label: 'Sapi patungan 1/7', price: 3_500_000, note: 'Satu bagian dari tujuh' },
  sapi: { label: 'Sapi utuh', price: 24_000_000, note: 'Untuk tujuh orang' },
}

export interface KurbanPlanResult {
  saved: number
  remaining: number
  pct: number
  daysLeft: number
  weeksLeft: number
  monthsLeft: number
  perWeek: number
  perMonth: number
}

export function kurbanPlan(target: number, saved: number, eid: Date, now = new Date()): KurbanPlanResult {
  const remaining = Math.max(0, target - saved)
  const daysLeft = Math.max(0, Math.ceil((eid.getTime() - now.getTime()) / 86_400_000))
  const weeksLeft = Math.max(1, Math.ceil(daysLeft / 7))
  const monthsLeft = Math.max(1, Math.ceil(daysLeft / 30.44))
  const roundUp = (n: number) => Math.ceil(n / 1000) * 1000
  return {
    saved,
    remaining,
    pct: target > 0 ? Math.min(100, Math.round((saved / target) * 100)) : 0,
    daysLeft,
    weeksLeft,
    monthsLeft,
    perWeek: roundUp(remaining / weeksLeft),
    perMonth: roundUp(remaining / monthsLeft),
  }
}

export function rupiah(n: number, hidden = false) {
  if (hidden) return 'Rp •••••'
  return 'Rp' + Math.round(n).toLocaleString('id-ID')
}

/** Short form: Rp3,5 jt */
export function rupiahShort(n: number, hidden = false) {
  if (hidden) return 'Rp •••'
  if (n >= 1_000_000) return 'Rp' + (n / 1_000_000).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' jt'
  if (n >= 1_000) return 'Rp' + Math.round(n / 1_000).toLocaleString('id-ID') + ' rb'
  return 'Rp' + n
}
