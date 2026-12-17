import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import { stripBasmalah } from './quran'

describe('stripBasmalah', () => {
  const withB = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ قُلْ هُوَ ٱللَّهُ أَحَدٌ'
  it('removes the basmalah from ayah 1', () => {
    expect(stripBasmalah(112, 1, withB)).toBe('قُلْ هُوَ ٱللَّهُ أَحَدٌ')
  })
  it('keeps it for Al-Fatihah', () => {
    expect(stripBasmalah(1, 1, withB)).toBe(withB)
  })
})
