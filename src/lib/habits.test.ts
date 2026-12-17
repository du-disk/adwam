import { describe, expect, it } from 'vitest'
import { computeStreak, kurbanPlan, rupiah, rupiahShort } from './habits'
import { nextIdulAdha, nextRamadhan, toHijri } from './hijri'

const day = (date: string, m = 5) => ({ date, learn_minutes: m, lessons: 0, ayat: 0 })

describe('computeStreak', () => {
  const now = new Date('2026-12-17T10:00:00')
  it('counts consecutive days ending today', () => {
    expect(computeStreak([day('2026-12-15'), day('2026-12-16'), day('2026-12-17')], now)).toMatchObject({ current: 3, best: 3, away: 0 })
  })
  it('keeps the streak alive if today is not done yet', () => {
    expect(computeStreak([day('2026-12-15'), day('2026-12-16')], now)).toMatchObject({ current: 2, away: 1 })
  })
  it('resets gently after a gap and reports days away', () => {
    expect(computeStreak([day('2026-12-01'), day('2026-12-02'), day('2026-12-03')], now)).toMatchObject({ current: 0, best: 3, away: 14 })
  })
  it('ignores inactive days', () => {
    expect(computeStreak([day('2026-12-17', 0)], now).current).toBe(0)
  })
})

describe('kurbanPlan', () => {
  it('splits the remaining amount', () => {
    const r = kurbanPlan(3_500_000, 500_000, new Date('2027-05-16'), new Date('2026-12-17'))
    expect(r.remaining).toBe(3_000_000)
    expect(r.pct).toBe(14)
    expect(r.monthsLeft).toBe(5)
    expect(r.perMonth).toBe(600_000)
    expect(r.perWeek).toBeGreaterThan(100_000)
  })
  it('is done when saved >= target', () => {
    expect(kurbanPlan(1000, 2000, new Date('2027-05-16'), new Date('2026-12-17'))).toMatchObject({ remaining: 0, pct: 100, perWeek: 0 })
  })
})

describe('hijri', () => {
  it('converts a known date', () => {
    // 1 Ramadhan 1447 H (Umm al-Qura) = 18 Feb 2026
    expect(toHijri(new Date('2026-02-18T12:00:00'))).toMatchObject({ month: 9, day: 1, year: 1447 })
  })
  it('finds the next Idul Adha and Ramadhan after Dec 2026', () => {
    const from = new Date('2026-12-17T12:00:00')
    const adha = nextIdulAdha(from)
    const ram = nextRamadhan(from)
    expect(adha.getFullYear()).toBe(2027)
    expect(adha.getMonth()).toBe(4) // May
    expect(ram.getMonth()).toBe(1) // Feb
  })
})

describe('rupiah', () => {
  it('formats', () => {
    expect(rupiah(3500000)).toBe('Rp3.500.000')
    expect(rupiahShort(3500000)).toBe('Rp3,5 jt')
    expect(rupiah(1, true)).toBe('Rp •••••')
  })
})
