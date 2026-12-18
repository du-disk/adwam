import { describe, expect, it } from 'vitest'
import { dayInfo, monthGrid, ramadhanSpan, mainKind, fastsInLast, dayKey } from './puasa'

const D = (y: number, m: number, d: number) => new Date(y, m - 1, d, 12)

describe('puasa', () => {
  it('marks Monday and Thursday', () => {
    expect(dayInfo(D(2026, 12, 21)).kinds).toContain('senin')
    expect(dayInfo(D(2026, 12, 24)).kinds).toContain('kamis')
  })
  it('finds Ramadhan 1448 around 8 Feb 2027 and its forbidden Eid', () => {
    const r = ramadhanSpan(D(2026, 12, 18))
    expect(r.inRamadhan).toBe(false)
    expect(Math.abs(r.start.getTime() - D(2027, 2, 8).getTime()) / 86400000).toBeLessThanOrEqual(2)
    expect(r.days === 29 || r.days === 30).toBe(true)
    const eid = new Date(r.start.getFullYear(), r.start.getMonth(), r.start.getDate() + r.days, 12)
    expect(dayInfo(eid).forbid).toBe('idulfitri')
    expect(dayInfo(eid).kinds).toEqual([])
    expect(mainKind(dayInfo(r.start).kinds)).toBe('ramadhan')
  })
  it('in Ramadhan only ramadhan is listed', () => {
    const r = ramadhanSpan(D(2026, 12, 18))
    const mon = new Date(r.start); while (mon.getDay() !== 1) mon.setDate(mon.getDate() + 1)
    expect(dayInfo(mon).kinds).toEqual(['ramadhan'])
  })
  it('offset shifts the hijri date by a day', () => {
    const a = dayInfo(D(2026, 12, 18)), b = dayInfo(D(2026, 12, 18), 1)
    expect(b.hijri.day === a.hijri.day + 1 || b.hijri.day === 1).toBe(true)
  })
  it('grid starts on Monday and fills whole weeks', () => {
    const g = monthGrid(2026, 11)
    expect(g.length % 7).toBe(0)
    expect(g.findIndex(Boolean)).toBe(1) // 1 Dec 2026 is a Tuesday
  })
  it('counts recent fasts', () => {
    const t = D(2026, 12, 18)
    expect(fastsInLast({ [dayKey(t)]: 1, [dayKey(D(2026, 12, 14))]: 1, [dayKey(D(2026, 10, 1))]: 1 }, t)).toBe(2)
  })
  it('Friday alone is flagged only without another reason', () => {
    expect(dayInfo(D(2026, 12, 18)).fridayAlone).toBe(dayInfo(D(2026, 12, 18)).kinds.length === 0)
  })
})
