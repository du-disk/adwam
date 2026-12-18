import { Capacitor } from '@capacitor/core'
import { App } from '@capacitor/app'
import { Browser } from '@capacitor/browser'
import { SocialLogin } from '@capgo/capacitor-social-login'
import { LocalNotifications, type LocalNotificationSchema } from '@capacitor/local-notifications'
import { useSettings } from '../state/settings'
import { PRAYER_LABEL, WAJIB, prayerTimes } from './prayer'
import { supabase } from './supabase'

/** True inside the Android / iOS app (Capacitor), false on the web. */
export const isNative = Capacitor.isNativePlatform()
export const platform = Capacitor.getPlatform()

/** Deep link the Google sign-in page sends the user back to. Add it to Supabase Auth > URL Configuration. */
export const AUTH_REDIRECT = 'com.adwam.app://login'

/** Set by the build when an adzan recording was bundled (android res/raw/adzan.mp3, iOS adzan.caf). */
const HAS_ADZAN = !!import.meta.env.VITE_ADZAN_SOUND

/**
 * iOS keeps at most 64 pending local notifications per app, so it gets fewer days.
 * Android has no such limit; 30 days keeps adzan working even if the app is not opened for weeks.
 */
const DAYS = platform === 'ios' ? 10 : 30

const ADZAN_CHANNEL = HAS_ADZAN ? 'adzan-v1' : 'sholat-v1'
const NGAJI_CHANNEL = 'ngaji-v1'

const hhmm = (d: Date) => d.toTimeString().slice(0, 5)

async function ensureChannels() {
  if (platform !== 'android') return
  await LocalNotifications.createChannel({
    id: ADZAN_CHANNEL,
    name: HAS_ADZAN ? 'Adzan' : 'Waktu sholat',
    description: 'Pengingat masuk waktu sholat wajib',
    importance: 5,
    visibility: 1,
    vibration: true,
    ...(HAS_ADZAN ? { sound: 'adzan.mp3' } : {}),
  })
  await LocalNotifications.createChannel({
    id: NGAJI_CHANNEL,
    name: 'Pengingat ngaji',
    description: 'Pengingat pelajaran harian',
    importance: 4,
    visibility: 1,
  })
}

/** Build the notifications for the next DAYS days from the current settings. Exported for tests. */
export function buildSchedule(now = new Date(), days = DAYS, exact = true): LocalNotificationSchema[] {
  const s = useSettings.getState()
  const out: LocalNotificationSchema[] = []
  const sound = HAS_ADZAN ? (platform === 'ios' ? 'adzan.caf' : 'adzan.mp3') : undefined
  for (let d = 0; d < days; d++) {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + d, 12)
    const t = prayerTimes(s.place, day)
    WAJIB.forEach((k, i) => {
      if (!s.notify[k] || t[k] <= now) return
      out.push({
        id: 100000 + d * 10 + i,
        title: 'Waktunya sholat ' + PRAYER_LABEL[k],
        body: PRAYER_LABEL[k] + ' ' + hhmm(t[k]) + ' · ' + s.place.name,
        channelId: ADZAN_CHANNEL,
        sound,
        schedule: { at: t[k], allowWhileIdle: true },
        isExactNotification: exact,
        interruptionLevel: 'timeSensitive',
      })
    })
    if (s.notify.ngaji) {
      const [h, m] = s.ngajiTime.split(':').map(Number)
      const at = new Date(day.getFullYear(), day.getMonth(), day.getDate(), h, m)
      if (at > now)
        out.push({
          id: 100000 + d * 10 + 7,
          title: 'Waktunya ngaji',
          body: 'Sedikit tapi rutin. Pelajaran hari ini sudah menunggu.',
          channelId: NGAJI_CHANNEL,
          schedule: { at, allowWhileIdle: true },
          isExactNotification: exact,
        })
    }
  }
  // iOS: never pass the 64 pending limit
  return platform === 'ios' ? out.slice(0, 60) : out
}

/**
 * Replace every pending reminder with a fresh schedule.
 * `ask` = the user just switched reminders on, so permission prompts are allowed.
 */
export async function scheduleReminders(ask = false): Promise<'ok' | 'denied'> {
  if (!isNative) return 'ok'
  let perm = await LocalNotifications.checkPermissions()
  if (perm.display !== 'granted' && ask) perm = await LocalNotifications.requestPermissions()
  if (perm.display !== 'granted') return 'denied'
  await ensureChannels()
  let exact = true
  if (platform === 'android') {
    const ex = await LocalNotifications.checkExactNotificationSetting().catch(() => ({ exact_alarm: 'granted' }))
    // Only open the "Alarms & reminders" settings screen when the user is switching reminders on.
    if (ex.exact_alarm !== 'granted' && !ask) exact = false
  }
  const pending = await LocalNotifications.getPending()
  if (pending.notifications.length) await LocalNotifications.cancel({ notifications: pending.notifications.map((n) => ({ id: n.id })) })
  const list = buildSchedule(new Date(), DAYS, exact)
  for (let i = 0; i < list.length; i += 50) await LocalNotifications.schedule({ notifications: list.slice(i, i + 50) })
  return 'ok'
}

/**
 * Google "Web application" OAuth client ID (the one Supabase's Google provider uses). Public, not a secret.
 * When set, Android shows the native Google account picker instead of a browser page.
 */
const GOOGLE_WEB_CLIENT_ID = import.meta.env.VITE_GOOGLE_WEB_CLIENT_ID as string | undefined

async function sha256Hex(text: string) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('')
}

let socialReady: Promise<void> | null = null

/** Google sign-in inside the app. */
export async function nativeGoogleSignIn() {
  if (platform === 'android' && GOOGLE_WEB_CLIENT_ID) {
    socialReady ??= SocialLogin.initialize({ google: { webClientId: GOOGLE_WEB_CLIENT_ID, skipAuthOnlyAuthorizationAfterSignIn: true } })
    await socialReady
    // Google puts the hashed nonce in the ID token; Supabase checks it against the raw one.
    const raw = crypto.randomUUID()
    const res = await SocialLogin.login({ provider: 'google', options: { nonce: await sha256Hex(raw) } })
    const r = res.result
    const idToken = r.responseType === 'online' ? r.idToken : null
    if (!idToken) throw new Error('Google tidak mengirim token')
    const { error } = await supabase!.auth.signInWithIdToken({ provider: 'google', token: idToken, nonce: raw })
    if (error) throw error
    return
  }
  // Fallback: Google's page in a secure browser tab, back through the com.adwam.app://login deep link.
  const { data, error } = await supabase!.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: AUTH_REDIRECT, skipBrowserRedirect: true },
  })
  if (error || !data.url) throw error ?? new Error('no url')
  await Browser.open({ url: data.url, presentationStyle: 'popover' })
}

async function handleAuthUrl(url: string) {
  if (!url.startsWith(AUTH_REDIRECT) || !supabase) return
  const u = new URL(url.replace(/#/, '?'))
  const code = u.searchParams.get('code')
  if (code) await supabase.auth.exchangeCodeForSession(code)
  else {
    const access_token = u.searchParams.get('access_token')
    const refresh_token = u.searchParams.get('refresh_token')
    if (access_token && refresh_token) await supabase.auth.setSession({ access_token, refresh_token })
  }
  Browser.close().catch(() => {})
}

let started = false

/** Wire up the native shell once: deep links, Android back button, reminder rescheduling. */
export function startNative() {
  if (!isNative || started) return
  started = true
  document.documentElement.classList.add('native', 'native-' + platform)

  App.addListener('appUrlOpen', ({ url }) => void handleAuthUrl(url))
  App.addListener('backButton', ({ canGoBack }) => {
    if (canGoBack) window.history.back()
    else App.minimizeApp()
  })
  // Prayer times shift daily: top the schedule up whenever the app comes back.
  App.addListener('resume', () => void scheduleReminders())
  let last = ''
  const key = () => {
    const s = useSettings.getState()
    return JSON.stringify([s.notify, s.place, s.ngajiTime])
  }
  last = key()
  useSettings.subscribe(() => {
    const k = key()
    if (k === last) return
    last = k
    void scheduleReminders()
  })
  void scheduleReminders()
}
