/**
 * Parser for the alquran.cloud `quran-tajweed` edition markup, e.g.
 *   "بِسْمِ [h:1[ٱ]للَّهِ [h:2[ٱ][l[ل]رَّحْمَ[n[ـٰ]نِ"
 * Tags: [code(:id)?[text]
 */
export interface TajweedSegment {
  text: string
  code?: string
}

const TAG = /\[([a-z])(?::\d+)?\[([^\]]*)\]/g

export function parseTajweed(src: string): TajweedSegment[] {
  const out: TajweedSegment[] = []
  let last = 0
  for (const m of src.matchAll(TAG)) {
    const i = m.index ?? 0
    if (i > last) out.push({ text: src.slice(last, i) })
    out.push({ text: m[2], code: m[1] })
    last = i + m[0].length
  }
  if (last < src.length) out.push({ text: src.slice(last) })
  return out
}

export function stripTajweed(src: string): string {
  return parseTajweed(src)
    .map((s) => s.text)
    .join('')
}
