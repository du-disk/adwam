import { describe, expect, it } from 'vitest'

// Prayer times are for Jakarta, so read the clock there.
;(globalThis as unknown as { process: { env: Record<string, string> } }).process.env.TZ = 'Asia/Jakarta'
import { buildSchedule } from './native'
import { useSettings } from '../state/settings'

describe('buildSchedule', () => {
  it('schedules every enabled prayer plus ngaji for each day, with unique ids', () => {
    const now = new Date(2027, 0, 10, 0, 30)
    const list = buildSchedule(now, 25) // stays before Ramadhan
    expect(list).toHaveLength(25 * 6)
    expect(new Set(list.map((n) => n.id)).size).toBe(list.length)
    expect(list.every((n) => n.schedule!.at! > now)).toBe(true)
    expect(list[0].title).toBe('Waktunya sholat Subuh')
  })

  it('skips prayers that are switched off or already passed', () => {
    useSettings.setState({ notify: { subuh: false, dzuhur: true, ashar: true, maghrib: true, isya: true, ngaji: false } })
    const noon = new Date(2027, 0, 10, 13, 0)
    const list = buildSchedule(noon, 1)
    expect(list.map((n) => n.title)).toEqual(['Waktunya sholat Ashar', 'Waktunya sholat Maghrib', 'Waktunya sholat Isya'])
  })

  it('adds sahur and berbuka on planned fasting days and in Ramadhan', () => {
    useSettings.setState({ notify: { subuh: false, dzuhur: false, ashar: false, maghrib: false, isya: false, ngaji: false }, puasa: { plan: { '2027-01-14': 'kamis' }, done: {}, qadha: 0, qadhaHide: false, hijriOffset: 0, remind: true } })
    const list = buildSchedule(new Date(2027, 0, 13, 20, 0), 2)
    expect(list.map((n) => n.title)).toEqual(['Waktunya sahur', 'Waktunya berbuka'])
    expect(list[0].body).toContain('Puasa Kamis')
    const ram = buildSchedule(new Date(2027, 1, 9, 1, 0), 1) // 2 Ramadhan 1448, no plan needed
    expect(ram.map((n) => n.title)).toEqual(['Waktunya sahur', 'Waktunya berbuka'])
    useSettings.setState({ puasa: { plan: {}, done: {}, qadha: 0, qadhaHide: false, hijriOffset: 0, remind: false } })
    expect(buildSchedule(new Date(2027, 1, 9, 1, 0), 1)).toEqual([])
  })
})
