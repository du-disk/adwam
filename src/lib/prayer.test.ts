import { describe, expect, it } from 'vitest'
import { countdown, nextPrayer, prayerTimes, qiblaDirection, DEFAULT_PLACE } from './prayer'

// Jakarta, 17 Desember 2026. Kemenag's Jakarta table for mid-December is roughly
// Subuh 04:0x, Dzuhur 11:4x, Maghrib 18:0x, Isya 19:2x (WIB).
const wib = (d: Date) => {
  const x = new Date(d.getTime() + 7 * 3600_000)
  return x.getUTCHours() * 60 + x.getUTCMinutes()
}

describe('prayerTimes', () => {
  const t = prayerTimes(DEFAULT_PLACE, new Date('2026-12-17T05:00:00Z'))
  it('is in the Kemenag ballpark for Jakarta', () => {
    expect(wib(t.subuh)).toBeGreaterThanOrEqual(3 * 60 + 55)
    expect(wib(t.subuh)).toBeLessThanOrEqual(4 * 60 + 15)
    expect(wib(t.dzuhur)).toBeGreaterThanOrEqual(11 * 60 + 40)
    expect(wib(t.dzuhur)).toBeLessThanOrEqual(11 * 60 + 55)
    expect(wib(t.maghrib)).toBeGreaterThanOrEqual(17 * 60 + 55)
    expect(wib(t.maghrib)).toBeLessThanOrEqual(18 * 60 + 15)
    expect(wib(t.isya)).toBeGreaterThan(wib(t.maghrib) + 60)
  })
  it('orders the day correctly', () => {
    expect(t.subuh < t.terbit && t.terbit < t.dzuhur && t.dzuhur < t.ashar && t.ashar < t.maghrib && t.maghrib < t.isya).toBe(true)
  })
})

describe('nextPrayer', () => {
  it('rolls to tomorrow subuh after isya', () => {
    const late = new Date('2026-12-17T16:30:00Z')
    const n = nextPrayer(DEFAULT_PLACE, late)
    expect(n.key).toBe('subuh')
    expect(n.at.getTime()).toBeGreaterThan(late.getTime())
  })
  it('finds dzuhur mid-morning', () => {
    expect(nextPrayer(DEFAULT_PLACE, new Date('2026-12-17T02:00:00Z')).key).toBe('dzuhur')
  })
})

describe('qibla', () => {
  it('points west-northwest from Jakarta (~295°)', () => {
    const q = qiblaDirection(DEFAULT_PLACE)
    expect(q).toBeGreaterThan(290)
    expect(q).toBeLessThan(300)
  })
})

describe('countdown', () => {
  it('formats', () => {
    expect(countdown(65_000)).toBe('01:05')
    expect(countdown(3_725_000)).toBe('1:02:05')
  })
})
