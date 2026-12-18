import { describe, expect, it } from 'vitest'
import { buildSnapshot, parseOpenUrl, WIDGET_DAYS } from './widget'
import { DEFAULT_PLACE } from './prayer'

describe('widget snapshot', () => {
  const now = new Date(2026, 11, 18, 18, 24)
  const snap = buildSnapshot({
    now,
    place: DEFAULT_PLACE,
    placeSet: true,
    logs: { '2026-12-18': ['subuh', 'dzuhur'] },
    til: [6, 20],
    bel: [5, 10],
    streak: 12,
    last: { surah: 18, ayah: 10 },
    puasa: { plan: { '2026-12-21': 'senin' }, done: {}, hijriOffset: 0 },
    dz: { pagi: true, petang: false, bada: 1 },
    theme: 'adwam',
  })
  it('covers yesterday and the next month, times in order', () => {
    expect(snap.days).toHaveLength(WIDGET_DAYS + 1)
    expect(snap.days[1].d).toBe('2026-12-18')
    for (const d of snap.days) for (let i = 1; i < 6; i++) expect(d.t[i]).toBeGreaterThan(d.t[i - 1])
  })
  it('points at the next ayah and lists planned fasts', () => {
    expect(snap.last).toEqual({ s: 18, name: 'Al-Kahf', a: 11, total: 110 })
    expect(snap.fast['2026-12-21']).toBeTruthy()
    expect(snap.dz.d).toBe('2026-12-18')
  })
  it('reads widget links', () => {
    expect(parseOpenUrl('com.adwam.app://buka/quran?s=18&a=11')).toEqual({ to: 'quran', s: 18, a: 11, m: undefined })
    expect(parseOpenUrl('com.adwam.app://buka/pp?m=petang')?.m).toBe('petang')
    expect(parseOpenUrl('com.adwam.app://login#x')).toBeNull()
  })
})
