import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useMemo, useState } from 'react'
import { useSettings } from '../state/settings'
import { db, save, today, type DayActivity } from './db'
import { computeStreak } from './habits'
import { nextPrayer, prayerTimes } from './prayer'

export function useNow(intervalMs = 1000) {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), intervalMs)
    return () => clearInterval(t)
  }, [intervalMs])
  return now
}

export function usePrayerTimes(now: Date) {
  const place = useSettings((s) => s.place)
  const dayKey = today(now)
  const times = useMemo(() => prayerTimes(place, now), [place, dayKey]) // eslint-disable-line react-hooks/exhaustive-deps
  const next = nextPrayer(place, now)
  return { place, times, next }
}

const emptyDay = (date: string): DayActivity => ({
  id: date,
  date,
  learn_minutes: 0,
  lessons: 0,
  ayat: 0,
  dzikir_bada: 0,
  dzikir_pagi: false,
  dzikir_petang: false,
  updated_at: '',
})

export async function bumpActivity(patch: (d: DayActivity) => Partial<DayActivity>, date = today()) {
  const cur = (await db.activity.get(date)) ?? emptyDay(date)
  await save(db.activity, { ...cur, ...patch(cur) })
}

export function useToday() {
  const date = today()
  return useLiveQuery(async () => (await db.activity.get(date)) ?? emptyDay(date), [date]) ?? emptyDay(date)
}

export function useStreak() {
  const rows = useLiveQuery(() => db.activity.toArray(), []) ?? []
  return { streak: computeStreak(rows), rows }
}

export function usePrayerLog(date = today()) {
  const rows = useLiveQuery(() => db.prayer_log.where('date').equals(date).toArray(), [date]) ?? []
  const done = new Set(rows.filter((r) => r.done && !r.deleted).map((r) => r.key))
  const toggle = async (key: string) => {
    const id = `${date}:${key}`
    const cur = await db.prayer_log.get(id)
    await save(db.prayer_log, { id, date, key, done: !cur?.done })
    return !cur?.done
  }
  return { done, toggle }
}

/** Week strip (Mon..Sun of current week) with activity flags. */
export function weekDays(rows: DayActivity[], now = new Date()) {
  const byDate = new Map(rows.map((r) => [r.date, r]))
  const start = new Date(now)
  const dow = (start.getDay() + 6) % 7
  start.setDate(start.getDate() - dow)
  const labels = ['S', 'S', 'R', 'K', 'J', 'S', 'M']
  return labels.map((l, i) => {
    const d = new Date(start)
    d.setDate(start.getDate() + i)
    const key = today(d)
    const a = byDate.get(key)
    return { label: l, date: key, minutes: a?.learn_minutes ?? 0, active: !!a && (a.learn_minutes > 0 || a.lessons > 0 || a.ayat > 0), isToday: key === today(now) }
  })
}
