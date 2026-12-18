/**
 * Quran text, translation and audio from the free alquran.cloud API.
 * Text: Tanzil (quran-uthmani), translation: Kemenag RI (id.indonesian),
 * tajwid markup: quran-tajweed, latin: en.transliteration, audio: Mishary Alafasy.
 * Responses are cached by the service worker (stale-while-revalidate) and in IndexedDB.
 */
import { db, getMeta, setMeta } from './db'
import { SURAH } from './surahs'
import { useSettings } from '../state/settings'

const API = 'https://api.alquran.cloud/v1'
export const AUDIO_BASE = 'https://cdn.islamic.network/quran/audio/128/ar.alafasy'

export interface Ayah {
  number: number // global 1..6236
  numberInSurah: number
  arabic: string
  tajweed: string
  latin: string
  translation: string
  juz: number
  page: number
}

export interface SurahText {
  number: number
  ayahs: Ayah[]
}

const BISMILLAH_PREFIX = /^بِسْمِ\s+[ٱا]للَّهِ\s+[ٱا]لرَّحْمَ[^\s]*\s+[ٱا]لرَّحِيمِ\s*/

/** alquran.cloud prepends the basmalah to ayah 1 of every surah except 1 and 9. */
export function stripBasmalah(surah: number, ayah: number, text: string): string {
  if (surah === 1 || surah === 9 || ayah !== 1) return text
  return text.replace(BISMILLAH_PREFIX, '')
}

function stripTajweedBasmalah(surah: number, ayah: number, text: string): string {
  if (surah === 1 || surah === 9 || ayah !== 1) return text
  // the tajweed edition carries markup inside the basmalah; cut after the 4th word
  const words = text.split(' ')
  return words.length > 4 ? words.slice(4).join(' ') : text
}

interface ApiAyah {
  number: number
  numberInSurah: number
  text: string
  juz: number
  page: number
}
interface ApiEdition {
  edition: { identifier: string }
  ayahs: ApiAyah[]
}

// Preview builds (VITE_PREVIEW_QURAN=1) carry a few sample surahs, because the preview
// sandbox cannot reach the Quran servers. Normal builds have no such file.
type PreviewSurah = { ayahs: Ayah[]; kem: string[]; tafsir: string[] }
const PREVIEW_FILES = import.meta.glob('../content/previewQuran.json', { import: 'default' })
let previewData: Promise<Record<string, PreviewSurah> | null> | null = null
function previewSurah(n: number): Promise<PreviewSurah | null> {
  const f = import.meta.env.VITE_PREVIEW_QURAN ? Object.values(PREVIEW_FILES)[0] : undefined
  if (!f) return Promise.resolve(null)
  previewData ||= (f() as Promise<Record<string, PreviewSurah>>).catch(() => null)
  return previewData.then((d) => d?.[String(n)] ?? null)
}
function previewNames(): Promise<string[] | null> {
  return previewSurah(0).then(() => (previewData ? previewData.then((d) => (d as unknown as { names?: string[] })?.names ?? null) : null))
}

const MEM = new Map<number, SurahText>()
const INFLIGHT = new Map<number, Promise<SurahText>>()

/** A surah already in memory, so a screen can show it without waiting a frame. */
export function peekSurah(n: number): SurahText | undefined {
  return MEM.get(n)
}

/** Surah numbers saved on this device (readable offline). */
export async function savedSurahs(): Promise<number[]> {
  return (await db.surahs.toCollection().primaryKeys()) as number[]
}

/** Load a surah: memory, then IndexedDB, then network. Parallel calls share one request. */
export function fetchSurah(n: number): Promise<SurahText> {
  const m = MEM.get(n)
  if (m) return Promise.resolve(m)
  let p = INFLIGHT.get(n)
  if (!p) {
    p = loadSurah(n).then((s) => { MEM.set(n, s); return s }).finally(() => INFLIGHT.delete(n))
    INFLIGHT.set(n, p)
  }
  return p
}

async function loadSurah(n: number): Promise<SurahText> {
  const cached = await db.surahs.get(n)
  if (cached) return cached
  const pv = await previewSurah(n)
  if (pv) { const sp = { number: n, ayahs: pv.ayahs }; await db.surahs.put(sp); return sp }
  const res = await fetch(`${API}/surah/${n}/editions/quran-uthmani,quran-tajweed,id.indonesian,en.transliteration`)
  if (!res.ok) throw new Error(`Gagal memuat surat (${res.status})`)
  const json = (await res.json()) as { data: ApiEdition[] }
  const by = Object.fromEntries(json.data.map((e) => [e.edition.identifier, e.ayahs]))
  const ar = by['quran-uthmani']
  const surah: SurahText = {
    number: n,
    ayahs: ar.map((a, i) => ({
      number: a.number,
      numberInSurah: a.numberInSurah,
      arabic: stripBasmalah(n, a.numberInSurah, a.text),
      tajweed: stripTajweedBasmalah(n, a.numberInSurah, by['quran-tajweed']?.[i]?.text ?? a.text),
      latin: by['en.transliteration']?.[i]?.text ?? '',
      translation: by['id.indonesian']?.[i]?.text ?? '',
      juz: a.juz,
      page: a.page,
    })),
  }
  await db.surahs.put(surah)
  return surah
}

/** Reciters available per ayah on the Islamic Network CDN (same source as alquran.cloud). */
export const QARI = [
  { id: 'ar.alafasy', name: 'Syekh Misyari Rasyid Al-Afasy' },
  { id: 'ar.abdurrahmaansudais', name: 'Syekh Abdurrahman As-Sudais' },
  { id: 'ar.saoodshuraym', name: "Syekh Su'ud Asy-Syuraim" },
  { id: 'ar.mahermuaiqly', name: 'Syekh Maher Al-Muaiqly' },
  { id: 'ar.husary', name: 'Syekh Mahmud Khalil Al-Husary' },
  { id: 'ar.minshawi', name: 'Syekh Muhammad Shiddiq Al-Minsyawi' },
] as const

/** Audio URLs for one ayah, best bitrate first (not every reciter has every bitrate). */
export function ayahAudio(globalNumber: number, qari?: string): string[] {
  const id = qari || useSettings.getState().qari || 'ar.alafasy'
  return [128, 192, 64].map((b) => `https://cdn.islamic.network/quran/audio/${b}/${id}/${globalNumber}.mp3`)
}

export const BASMALAH = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ'

/** First ayah of each juz (surah, ayah), standard Madinah division. */
export const JUZ_START: [number, number][] = [
  [1, 1], [2, 142], [2, 253], [3, 93], [4, 24], [4, 148], [5, 82], [6, 111], [7, 88], [8, 41],
  [9, 93], [11, 6], [12, 53], [15, 1], [17, 1], [18, 75], [21, 1], [23, 1], [25, 21], [27, 56],
  [29, 46], [33, 31], [36, 28], [39, 32], [41, 47], [46, 1], [51, 31], [58, 1], [67, 1], [78, 1],
]

/** Global ayah number (1..6236) of surah:ayah. */
export function globalAyah(surah: number, ayah: number) {
  let n = 0
  for (let i = 0; i < surah - 1; i++) n += SURAH[i][2]
  return n + ayah
}

/** Juz (1..30) of a global ayah number. */
export function juzOf(global: number) {
  let j = 1
  for (let i = 0; i < 30; i++) if (globalAyah(...JUZ_START[i]) <= global) j = i + 1
  return j
}

/** Arabic surah names from the API, cached on the device. */
export async function fetchSurahNames(): Promise<string[]> {
  const cached = await getMeta<string[] | null>('surah-names', null)
  if (cached?.length === 114) return cached
  const pn = await previewNames()
  if (pn?.length === 114) return pn
  const res = await fetch(`${API}/surah`)
  if (!res.ok) throw new Error('names ' + res.status)
  const json = (await res.json()) as { data: { number: number; name: string }[] }
  const names = json.data.map((s) => s.name.replace(/^سُورَةُ\s+/, ''))
  await setMeta('surah-names', names)
  return names
}

/**
 * Tafsir Kemenag RI per ayah (from the open rioastamal/quran-json data set, taken from
 * the Kemenag Quran app). Shown labelled as not yet checked by an ustadz; to be replaced
 * by a manhaj-reviewed tafsir later. Cached in IndexedDB after the first load.
 */
const TAFSIR_URLS = [
  (n: number) => `https://cdn.jsdelivr.net/gh/rioastamal/quran-json@master/surah/${n}.json`,
  (n: number) => `https://raw.githubusercontent.com/rioastamal/quran-json/master/surah/${n}.json`,
]
export const TAFSIR_SOURCE = 'Tafsir Kemenag RI'

type KemenagJson = Record<string, { text?: Record<string, string>; tafsir?: { id?: { kemenag?: { text?: Record<string, string> } } } }>

async function fetchKemenagJson(n: number): Promise<KemenagJson> {
  let lastErr: unknown = null
  for (const url of TAFSIR_URLS) {
    try {
      const res = await fetch(url(n))
      if (!res.ok) throw new Error('kemenag ' + res.status)
      return (await res.json()) as KemenagJson
    } catch (e) {
      lastErr = e
    }
  }
  throw lastErr
}

function listOf(n: number, rec: Record<string, string> | undefined): string[] {
  return Array.from({ length: SURAH[n - 1][2] }, (_, i) => (rec?.[String(i + 1)] ?? '').trim())
}

/** Cache both the Kemenag Arabic text and the tafsir from one download. */
async function loadKemenag(n: number): Promise<{ text: string[]; tafsir: string[] }> {
  const pv = await previewSurah(n)
  if (pv) return { text: pv.kem, tafsir: pv.tafsir }
  const json = await fetchKemenagJson(n)
  const s = json[String(n)]
  const text = listOf(n, s?.text), tafsir = listOf(n, s?.tafsir?.id?.kemenag?.text)
  if (text.some(Boolean)) await setMeta('teks-kemenag:' + n, text)
  if (tafsir.some(Boolean)) await setMeta('tafsir-kemenag:' + n, tafsir)
  return { text, tafsir }
}

export async function fetchTafsir(n: number): Promise<string[]> {
  const cached = await getMeta<string[] | null>('tafsir-kemenag:' + n, null)
  if (cached?.length) return cached
  const { tafsir } = await loadKemenag(n)
  if (!tafsir.some(Boolean)) throw new Error('tafsir empty')
  return tafsir
}

/**
 * Arabic text in the Indonesian standard mushaf style (Mushaf Standar Indonesia, Kemenag RI),
 * from the same open data set. Used when the user picks "Indonesia (Kemenag)".
 */
export async function fetchKemenagText(n: number): Promise<string[]> {
  const cached = await getMeta<string[] | null>('teks-kemenag:' + n, null)
  if (cached?.length) return cached
  const { text } = await loadKemenag(n)
  if (!text.some(Boolean)) throw new Error('teks kosong')
  return text
}

/** Surahs whose Kemenag text (and tafsir) is saved on this device. */
export async function savedKemenag(): Promise<number[]> {
  const out: number[] = []
  for (let n = 1; n <= 114; n++) if ((await getMeta<string[] | null>('teks-kemenag:' + n, null))?.length) out.push(n)
  return out
}

/**
 * Save the whole Quran text for offline use: Madinah text, tajweed, translation and latin
 * (alquran.cloud), plus the Kemenag text and tafsir. Skips what is already saved, runs a few
 * requests at a time, and stops early when `ctl.stop` becomes true.
 */
export async function downloadQuran(ctl: { stop: boolean }, onProgress: (done: number, total: number) => void): Promise<{ done: number; failed: number }> {
  const haveA = new Set(await savedSurahs()), haveK = new Set(await savedKemenag())
  const isDone = (n: number) => haveA.has(n) && haveK.has(n)
  const todo = Array.from({ length: 114 }, (_, i) => i + 1).filter((n) => !isDone(n))
  let done = 114 - todo.length, failed = 0, next = 0
  onProgress(done, 114)
  const worker = async () => {
    while (!ctl.stop && next < todo.length) {
      const n = todo[next++]
      try {
        if (!haveA.has(n)) await loadSurah(n)
        if (!haveK.has(n)) await fetchKemenagText(n)
        done++
      } catch {
        failed++
      }
      if (!ctl.stop) onProgress(done, 114)
    }
  }
  await Promise.all([worker(), worker(), worker()])
  return { done, failed }
}
