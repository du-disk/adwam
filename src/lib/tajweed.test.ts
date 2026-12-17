import { describe, expect, it } from 'vitest'
import { parseTajweed, stripTajweed } from './tajweed'

describe('parseTajweed', () => {
  const src = 'بِسْمِ [h:1[ٱ]للَّهِ [h:2[ٱ][l[ل]رَّحْمَ[n[ـٰ]نِ'
  it('splits tagged segments', () => {
    const segs = parseTajweed(src)
    expect(segs.filter((s) => s.code).map((s) => s.code)).toEqual(['h', 'h', 'l', 'n'])
    expect(segs[0]).toEqual({ text: 'بِسْمِ ' })
  })
  it('strips markup back to plain text', () => {
    expect(stripTajweed(src)).toBe('بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ')
  })
  it('handles text without tags', () => {
    expect(parseTajweed('قُلْ')).toEqual([{ text: 'قُلْ' }])
  })
})
