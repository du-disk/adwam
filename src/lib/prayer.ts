import { CalculationMethod, Coordinates, Madhab, PrayerTimes, Qibla, SunnahTimes } from 'adhan'

export type PrayerKey = 'subuh' | 'terbit' | 'dzuhur' | 'ashar' | 'maghrib' | 'isya'
export type WajibKey = Exclude<PrayerKey, 'terbit'>
export const WAJIB: WajibKey[] = ['subuh', 'dzuhur', 'ashar', 'maghrib', 'isya']
export const PRAYER_LABEL: Record<PrayerKey, string> = {
  subuh: 'Subuh',
  terbit: 'Terbit',
  dzuhur: 'Dzuhur',
  ashar: 'Ashar',
  maghrib: 'Maghrib',
  isya: 'Isya',
}

export interface Place {
  lat: number
  lng: number
  name: string
}

/** Default when the user has not shared a location yet: Jakarta. */
export const DEFAULT_PLACE: Place = { lat: -6.2088, lng: 106.8456, name: 'Jakarta' }

/**
 * Kemenag RI parameters: Subuh 20°, Isya 18°, Ashar Syafi'i (bayangan 1x),
 * ihtiyat 2 menit. Must still be cross-checked against the official Kemenag table.
 */
export function kemenagParams() {
  const p = CalculationMethod.Other()
  p.fajrAngle = 20
  p.ishaAngle = 18
  p.madhab = Madhab.Shafi
  p.adjustments = { fajr: 2, sunrise: -2, dhuhr: 2, asr: 2, maghrib: 2, isha: 2 }
  return p
}

export type DayTimes = Record<PrayerKey, Date>

export function prayerTimes(place: Place, date = new Date()): DayTimes {
  const pt = new PrayerTimes(new Coordinates(place.lat, place.lng), date, kemenagParams())
  return {
    subuh: pt.fajr,
    terbit: pt.sunrise,
    dzuhur: pt.dhuhr,
    ashar: pt.asr,
    maghrib: pt.maghrib,
    isya: pt.isha,
  }
}

/** Last third of the night (for qiyamul lail info). */
export function lastThird(place: Place, date = new Date()): Date {
  const pt = new PrayerTimes(new Coordinates(place.lat, place.lng), date, kemenagParams())
  return new SunnahTimes(pt).lastThirdOfTheNight
}

export interface NextPrayer {
  key: WajibKey
  at: Date
  /** index into WAJIB of the prayer whose time is running now, -1 before Subuh */
  currentIndex: number
}

export function nextPrayer(place: Place, now = new Date()): NextPrayer {
  const today = prayerTimes(place, now)
  let currentIndex = -1
  for (let i = 0; i < WAJIB.length; i++) {
    if (today[WAJIB[i]] <= now) currentIndex = i
  }
  if (currentIndex < WAJIB.length - 1) {
    const key = WAJIB[currentIndex + 1]
    return { key, at: today[key], currentIndex }
  }
  const tomorrow = new Date(now)
  tomorrow.setDate(tomorrow.getDate() + 1)
  return { key: 'subuh', at: prayerTimes(place, tomorrow).subuh, currentIndex }
}

export function qiblaDirection(place: Place): number {
  return Qibla(new Coordinates(place.lat, place.lng))
}

export function hhmm(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export function countdown(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  const pad = (n: number) => String(n).padStart(2, '0')
  return h > 0 ? `${h}:${pad(m)}:${pad(sec)}` : `${pad(m)}:${pad(sec)}`
}
