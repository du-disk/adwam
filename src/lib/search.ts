import { db } from './db'
import { SURAH } from './surahs'

/** Latin surah name in a loose form: lowercase letters only, e.g. "Al-Kahf" -> "alkahf". */
export function normLatin(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]/g, '')
}
const ARTICLE = /^(al|an|ar|as|at|ad|az|asy|adz|ash|ath)(?=[a-z]{3})/
const core = (s: string) => normLatin(s).replace(ARTICLE, '')

/** Arabic without harakat and with common letter variants folded, for loose matching. */
export function normArabic(s: string): string {
  return s
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
    .replace(/[ٱأإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ')
    .trim()
}
export const hasArabic = (s: string) => /[\u0600-\u06FF]/.test(s)

/** Surahs whose number, name or meaning matches the query, best first. */
export function findSurahs(q: string): number[] {
  const t = q.trim()
  if (!t) return []
  if (/^\d{1,3}$/.test(t)) { const n = Number(t); return n >= 1 && n <= 114 ? [n] : [] }
  const qn = normLatin(t), qc = core(t), ql = t.toLowerCase()
  if (!qn) return []
  const scored: [number, number][] = []
  SURAH.forEach(([name, arti], i) => {
    const n = normLatin(name), c = core(name)
    let sc = 0
    if (c === qc || n === qn) sc = 100
    else if (c.startsWith(qc) || n.startsWith(qn)) sc = 80
    else if (qc.length >= 4 && qc.startsWith(c)) sc = 70 // "kahfi" -> "kahf"
    else if (qc.length >= 3 && c.includes(qc)) sc = 50
    else if (ql.length >= 3 && arti.toLowerCase().includes(ql)) sc = 30
    if (sc) scored.push([i + 1, sc])
  })
  return scored.sort((a, b) => b[1] - a[1] || a[0] - b[0]).map((x) => x[0])
}

/** "2:255", "2 255", "baqarah 255", "al kahfi 10" -> a surah and ayah, if valid. */
export function parseRef(q: string): { s: number; a: number } | null {
  const t = q.trim()
  let m = t.match(/^(\d{1,3})\s*[:.\s/-]\s*(\d{1,3})$/)
  if (m) {
    const s = Number(m[1]), a = Number(m[2])
    return s >= 1 && s <= 114 && a >= 1 && a <= SURAH[s - 1][2] ? { s, a } : null
  }
  m = t.match(/^(.*\D)\s*[:\s]\s*(\d{1,3})$/)
  if (m) {
    const s = findSurahs(m[1])[0], a = Number(m[2])
    if (s && a >= 1 && a <= SURAH[s - 1][2]) return { s, a }
  }
  return null
}

export interface AyahHit { s: number; a: number; text: string; arabic: string; start: number; len: number }

/**
 * Words in the translation (or Arabic text) of surahs saved on this device.
 * Returns hits plus how many surahs were searched.
 */
export async function searchAyat(q: string, limit = 40): Promise<{ hits: AyahHit[]; searched: number; more: boolean }> {
  const t = q.trim()
  const ar = hasArabic(t)
  const needle = ar ? normArabic(t) : t.toLowerCase()
  if (needle.length < (ar ? 2 : 3)) return { hits: [], searched: 0, more: false }
  const all = await db.surahs.toArray()
  all.sort((x, y) => x.number - y.number)
  const hits: AyahHit[] = []
  let more = false
  for (const su of all) {
    for (const ay of su.ayahs) {
      const hay = ar ? normArabic(ay.arabic) : ay.translation.toLowerCase()
      const at = hay.indexOf(needle)
      if (at < 0) continue
      if (hits.length >= limit) { more = true; break }
      hits.push({ s: su.number, a: ay.numberInSurah, text: ay.translation, arabic: ay.arabic, start: ar ? -1 : at, len: needle.length })
    }
    if (more) break
  }
  return { hits, searched: all.length, more }
}
