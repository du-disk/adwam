import { describe, expect, it } from 'vitest'
import { findSurahs, parseRef, normArabic } from './search'

describe('search', () => {
  it('finds surahs by loose names', () => {
    expect(findSurahs('kahfi')[0]).toBe(18)
    expect(findSurahs('al mulk')[0]).toBe(67)
    expect(findSurahs('yasin')[0]).toBe(36)
    expect(findSurahs('fatiha')[0]).toBe(1)
    expect(findSurahs('36')).toEqual([36])
    expect(findSurahs('sapi')).toContain(2)
  })
  it('parses ayah references', () => {
    expect(parseRef('2:255')).toEqual({ s: 2, a: 255 })
    expect(parseRef('2 255')).toEqual({ s: 2, a: 255 })
    expect(parseRef('baqarah 255')).toEqual({ s: 2, a: 255 })
    expect(parseRef('al kahfi 10')).toEqual({ s: 18, a: 10 })
    expect(parseRef('1:8')).toBeNull()
  })
  it('folds Arabic', () => {
    expect(normArabic('ٱللَّهُ')).toBe('الله')
  })
})
