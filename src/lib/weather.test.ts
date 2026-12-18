import { describe, it, expect } from 'vitest'
import { wxKind, wxLabel } from './weather'
describe('weather', () => {
  it('maps WMO codes', () => {
    expect(wxKind(0)).toBe('clear'); expect(wxKind(3)).toBe('cloud'); expect(wxKind(53)).toBe('drizzle')
    expect(wxKind(63)).toBe('rain'); expect(wxKind(81)).toBe('rain'); expect(wxKind(95)).toBe('storm'); expect(wxKind(45)).toBe('fog')
  })
  it('labels in Indonesian', () => { expect(wxLabel(61)).toBe('Hujan ringan'); expect(wxLabel(95)).toBe('Hujan petir') })
})
