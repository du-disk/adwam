/** Hijri dates via Intl (Umm al-Qura). Indonesian official dates (sidang isbat) can differ by a day. */
const fmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { day: 'numeric', month: 'numeric', year: 'numeric' })

export interface HijriDate {
  day: number
  month: number
  year: number
}

export function toHijri(d: Date): HijriDate {
  const parts = fmt.formatToParts(d)
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value.replace(/\D/g, ''))
  return { day: get('day'), month: get('month'), year: get('year') }
}

export const HIJRI_MONTHS = [
  'Muharram', 'Shafar', "Rabi'ul Awwal", "Rabi'ul Akhir", 'Jumadil Ula', 'Jumadil Akhirah',
  'Rajab', "Sya'ban", 'Ramadhan', 'Syawwal', "Dzulqa'dah", 'Dzulhijjah',
]

export function hijriLabel(d: Date) {
  const h = toHijri(d)
  return `${h.day} ${HIJRI_MONTHS[h.month - 1]} ${h.year} H`
}

/** Next gregorian date (local noon) whose hijri date is month/day. */
export function nextHijri(month: number, day: number, from = new Date()): Date {
  const d = new Date(from.getFullYear(), from.getMonth(), from.getDate(), 12)
  for (let i = 0; i < 400; i++) {
    const h = toHijri(d)
    if (h.month === month && h.day === day) return d
    d.setDate(d.getDate() + 1)
  }
  return d
}

export const nextIdulAdha = (from?: Date) => nextHijri(12, 10, from)
export const nextRamadhan = (from?: Date) => nextHijri(9, 1, from)
