import { registerPlugin } from '@capacitor/core'
import { db, save, today } from './db'
import { bumpActivity } from './hooks'
import { WAJIB, prayerTimes, type Place } from './prayer'
import { addDays, dayInfo, dayKey, mainKind, FAST_LABEL, type FastKind } from './puasa'
import { SURAH } from './surahs'

/**
 * Android home-screen widgets (android/app/src/main/java/com/adwam/app/widget).
 * The app writes a snapshot (30 days of prayer times, today's logs and targets) that the
 * widgets read on their own, offline. Taps in a widget (log a prayer, finish a tasbih round)
 * are queued natively and applied here when the app comes back.
 */
interface WidgetPlugin {
  update(o: { data: string }): Promise<void>
  takeActions(): Promise<{ actions: string }>
}
const Native = registerPlugin<WidgetPlugin>('AdwamWidget')

export const WIDGET_DAYS = 31

export interface WidgetInput {
  now: Date
  place: Place
  placeSet: boolean
  logs: Record<string, string[]> // date -> wajib keys logged
  til: [number, number]
  bel: [number, number]
  streak: number
  last: { surah: number; ayah: number } | null
  puasa: { plan: Record<string, string>; done: Record<string, string>; hijriOffset: number } | null
  dz: { pagi: boolean; petang: boolean; bada: number }
  theme: 'adwam' | 'wallpaper'
}

export interface WidgetSnapshot {
  v: 1
  place: string
  placeSet: boolean
  /** day key -> [subuh, terbit, dzuhur, ashar, maghrib, isya] as epoch ms */
  days: { d: string; t: number[] }[]
  logs: Record<string, string[]>
  til: [number, number]
  bel: [number, number]
  streak: number
  last: { s: number; name: string; a: number; total: number } | null
  fast: Record<string, string>
  dz: { d: string; pagi: boolean; petang: boolean; bada: number }
  theme: 'adwam' | 'wallpaper'
}

const ORDER = ['subuh', 'terbit', 'dzuhur', 'ashar', 'maghrib', 'isya'] as const

export function buildSnapshot(i: WidgetInput): WidgetSnapshot {
  const start = addDays(i.now, -1)
  const days = Array.from({ length: WIDGET_DAYS + 1 }, (_, k) => {
    const day = addDays(start, k)
    const t = prayerTimes(i.place, day)
    return { d: dayKey(day), t: ORDER.map((p) => t[p].getTime()) }
  })
  const fast: Record<string, string> = {}
  if (i.puasa) {
    for (let k = 0; k < WIDGET_DAYS; k++) {
      const day = addDays(i.now, k), inf = dayInfo(day, i.puasa.hijriOffset || 0)
      if (inf.forbid || i.puasa.done[inf.key]) continue
      const planned = i.puasa.plan[inf.key]
      if (!planned && !inf.kinds.includes('ramadhan')) continue
      const kind = (planned && planned !== 'lain' ? planned : mainKind(inf.kinds)) as FastKind | null
      fast[inf.key] = kind ? FAST_LABEL[kind] : 'Puasa'
    }
  }
  const L = i.last
  const meta = L ? SURAH[L.surah - 1] : null
  return {
    v: 1,
    place: i.place.name,
    placeSet: i.placeSet,
    days,
    logs: i.logs,
    til: i.til,
    bel: i.bel,
    streak: i.streak,
    last: L && meta ? { s: L.surah, name: meta[0], a: Math.min(meta[2], (L.ayah || 0) + 1), total: meta[2] } : null,
    fast,
    dz: { d: dayKey(i.now), ...i.dz },
    theme: i.theme,
  }
}

let lastSent = ''

/** Send the snapshot to the widgets; skipped when nothing changed. Android app only. */
export async function pushWidget(i: WidgetInput) {
  const snap = JSON.stringify(buildSnapshot(i))
  if (snap === lastSent) return
  lastSent = snap
  try {
    await Native.update({ data: snap })
  } catch {
    lastSent = ''
  }
}

export type WidgetAction = { t: 'prayer'; date: string; key: string; on: boolean } | { t: 'dzikir'; date: string }

/** Apply what the user did in the widgets while the app was closed. */
export async function applyWidgetActions() {
  let list: WidgetAction[] = []
  try {
    list = JSON.parse((await Native.takeActions()).actions || '[]')
  } catch {
    return
  }
  for (const a of list) {
    if (a.t === 'prayer' && (WAJIB as string[]).includes(a.key)) await save(db.prayer_log, { id: a.date + ':' + a.key, date: a.date, key: a.key, done: a.on })
    else if (a.t === 'dzikir') await bumpActivity((d) => ({ dzikir_bada: (d.dzikir_bada || 0) + 1 }), a.date || today())
  }
}

/** Where a widget tap wants to go, from a com.adwam.app://buka/... link. */
export interface OpenRoute { to: string; s?: number; a?: number; m?: string }

export function parseOpenUrl(url: string): OpenRoute | null {
  const m = /^com\.adwam\.app:\/\/buka\/([a-z-]+)(?:\?(.*))?$/.exec(url)
  if (!m) return null
  const q = new URLSearchParams(m[2] || '')
  const n = (k: string) => (q.get(k) ? Number(q.get(k)) : undefined)
  return { to: m[1], s: n('s'), a: n('a'), m: q.get('m') ?? undefined }
}

/** Hand a route to the screens; kept until they are mounted. */
export function openRoute(r: OpenRoute) {
  const w = window as unknown as { __adwamOpen?: OpenRoute }
  w.__adwamOpen = r
  window.dispatchEvent(new CustomEvent('adwam:open', { detail: r }))
}
