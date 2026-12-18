import { describe, expect, it } from 'vitest'

// Prayer times are for Jakarta, so read the clock there.
;(globalThis as unknown as { process: { env: Record<string, string> } }).process.env.TZ = 'Asia/Jakarta'
import { buildSchedule } from './native'
import { useSettings } from '../state/settings'

describe('buildSchedule', () => {
  it('schedules every enabled prayer plus ngaji for each day, with unique ids', () => {
    const now = new Date(2027, 0, 10, 0, 30)
    const list = buildSchedule(now, 30)
    expect(list).toHaveLength(30 * 6)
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
})
