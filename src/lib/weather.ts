/** Current weather for the home hero, from Open-Meteo (free, no key). Cached 30 minutes per place. */
export type WxKind = 'clear' | 'cloud' | 'fog' | 'drizzle' | 'rain' | 'storm'
export interface Wx { code: number; temp: number; isDay: boolean; at: number }

/** WMO weather code -> what we draw. */
export function wxKind(code: number): WxKind {
  if (code >= 95) return 'storm'
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return 'rain'
  if (code >= 51 && code <= 57) return 'drizzle'
  if (code === 45 || code === 48) return 'fog'
  if (code >= 2 && code <= 3) return 'cloud'
  if (code >= 71 && code <= 86) return 'rain' // snow codes: not expected here, treat as wet weather
  return 'clear'
}

const LABEL: Record<number, string> = {
  0: 'Cerah', 1: 'Cerah berawan', 2: 'Berawan', 3: 'Mendung', 45: 'Berkabut', 48: 'Berkabut',
  51: 'Gerimis', 53: 'Gerimis', 55: 'Gerimis lebat', 56: 'Gerimis', 57: 'Gerimis',
  61: 'Hujan ringan', 63: 'Hujan', 65: 'Hujan lebat', 66: 'Hujan', 67: 'Hujan lebat',
  80: 'Hujan ringan', 81: 'Hujan', 82: 'Hujan sangat lebat', 95: 'Hujan petir', 96: 'Hujan petir', 99: 'Hujan petir lebat',
}
export const wxLabel = (code: number) => LABEL[code] ?? (wxKind(code) === 'rain' ? 'Hujan' : 'Cerah')

const TTL = 30 * 60 * 1000
const key = (lat: number, lng: number) => 'adwam-wx:' + lat.toFixed(2) + ',' + lng.toFixed(2)

export async function fetchWeather(lat: number, lng: number): Promise<Wx> {
  const k = key(lat, lng)
  try { const c = JSON.parse(localStorage.getItem(k) || 'null') as Wx | null; if (c && Date.now() - c.at < TTL) return c } catch { /* ignore */ }
  const url = 'https://api.open-meteo.com/v1/forecast?latitude=' + lat.toFixed(3) + '&longitude=' + lng.toFixed(3) + '&current=temperature_2m,weather_code,is_day&timezone=auto'
  const r = await fetch(url)
  if (!r.ok) throw new Error('weather ' + r.status)
  const j = await r.json()
  const w: Wx = { code: Number(j.current.weather_code), temp: Math.round(Number(j.current.temperature_2m)), isDay: j.current.is_day === 1, at: Date.now() }
  try { localStorage.setItem(k, JSON.stringify(w)) } catch { /* ignore */ }
  return w
}
