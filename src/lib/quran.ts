/**
 * Quran text, translation and audio from the free alquran.cloud API.
 * Text: Tanzil (quran-uthmani), translation: Kemenag RI (id.indonesian),
 * tajwid markup: quran-tajweed, latin: en.transliteration, audio: Mishary Alafasy.
 * Responses are cached by the service worker (stale-while-revalidate) and in IndexedDB.
 */
import { db } from './db'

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

export async function fetchSurah(n: number): Promise<SurahText> {
  const cached = await db.surahs.get(n)
  if (cached) return cached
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

export function ayahAudio(globalNumber: number) {
  return `${AUDIO_BASE}/${globalNumber}.mp3`
}

export const BASMALAH = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ'
