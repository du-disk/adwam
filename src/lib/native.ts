import { Capacitor } from '@capacitor/core'
import { App } from '@capacitor/app'
import { Browser } from '@capacitor/browser'
import { SocialLogin } from '@capgo/capacitor-social-login'
import { LocalNotifications, type LocalNotificationSchema } from '@capacitor/local-notifications'
import { useSettings } from '../state/settings'
import { PRAYER_LABEL, WAJIB, prayerTimes } from './prayer'
import { supabase } from './supabase'
import { sha256Hex } from './googleWeb'
import { soundById, type NotifSound } from '../content/sounds'
import { dayInfo, mainKind, FAST_LABEL, type FastKind } from './puasa'
import { applyWidgetActions, openRoute, parseOpenUrl } from './widget'

/** True inside the Android / iOS app (Capacitor), false on the web. */
export const isNative = Capacitor.isNativePlatform()
export const platform = Capacitor.getPlatform()

/** Deep link the Google sign-in page sends the user back to. Add it to Supabase Auth > URL Configuration. */
export const AUTH_REDIRECT = 'com.adwam.app://login'

/**
 * iOS keeps at most 64 pending local notifications per app, so it gets fewer days.
 * Android has no such limit; 30 days keeps adzan working even if the app is not opened for weeks.
 */
const DAYS = platform === 'ios' ? 10 : 30

const NGAJI_CHANNEL = 'ngaji-v2'

const hhmm = (d: Date) => d.toTimeString().slice(0, 5)

/** Android ties the sound to the channel and a channel's sound can't change: one channel per sound. */
const prayerChannel = (s: NotifSound, subuh = false) => `sholat-${s.id}${subuh && s.subuhFile ? '-subuh' : ''}-v2`

async function ensureChannels(sound: NotifSound) {
  if (platform !== 'android') return
  const want = new Set([prayerChannel(sound), prayerChannel(sound, true), NGAJI_CHANNEL])
  const { channels } = await LocalNotifications.listChannels()
  for (const c of channels) if (/^(sholat|adzan|ngaji)-/.test(c.id) && !want.has(c.id)) await LocalNotifications.deleteChannel({ id: c.id })
  for (const subuh of sound.subuhFile ? [false, true] : [false]) {
    const file = subuh ? sound.subuhFile : sound.file
    await LocalNotifications.createChannel({
      id: prayerChannel(sound, subuh),
      name: 'Waktu sholat' + (subuh ? ' Subuh' : '') + ' (' + sound.name + ')',
      description: 'Pengingat masuk waktu sholat wajib',
      importance: sound.id === 'senyap' ? 3 : 5,
      visibility: 1,
      vibration: sound.vibrate,
      ...(file ? { sound: file } : {}),
    })
  }
  await LocalNotifications.createChannel({
    id: NGAJI_CHANNEL,
    name: 'Pengingat ngaji',
    description: 'Pengingat pelajaran harian',
    importance: 4,
    visibility: 1,
    vibration: true,
    sound: 'nada_lembut.wav',
  })
}

/** Build the notifications for the next DAYS days from the current settings. Exported for tests. */
export function buildSchedule(now = new Date(), days = DAYS, exact = true): LocalNotificationSchema[] {
  const s = useSettings.getState()
  const out: LocalNotificationSchema[] = []
  const snd = soundById(s.notifSound)
  for (let d = 0; d < days; d++) {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + d, 12)
    const t = prayerTimes(s.place, day)
    WAJIB.forEach((k, i) => {
      if (!s.notify[k] || t[k] <= now) return
      out.push({
        id: 100000 + d * 10 + i,
        title: 'Waktunya sholat ' + PRAYER_LABEL[k],
        body: PRAYER_LABEL[k] + ' ' + hhmm(t[k]) + ' · ' + s.place.name,
        channelId: prayerChannel(snd, k === 'subuh'),
        // iOS plays the bundled file named here (Android uses the channel's sound)
        sound: platform === 'ios' ? ((k === 'subuh' && snd.subuhFile) || snd.file) : undefined,
        schedule: { at: t[k], allowWhileIdle: true },
        isExactNotification: exact,
        interruptionLevel: 'timeSensitive',
      })
    })
    // fasting: sahur 45 minutes before Subuh, and berbuka at Maghrib, on planned days and in Ramadhan
    const P = s.puasa
    if (P && P.remind) {
      const inf = dayInfo(day, P.hijriOffset || 0), fast = !inf.forbid && (!!P.plan[inf.key] || inf.kinds.includes('ramadhan')) && !P.done[inf.key]
      if (fast) {
        const k = (P.plan[inf.key] && P.plan[inf.key] !== 'lain' ? P.plan[inf.key] : mainKind(inf.kinds)) as FastKind | null
        const name = k ? FAST_LABEL[k] : 'Puasa', sahur = new Date(t.subuh.getTime() - 45 * 60000)
        if (sahur > now)
          out.push({ id: 100000 + d * 10 + 8, title: 'Waktunya sahur', body: name + ' · sahur sampai adzan Subuh ' + hhmm(t.subuh), channelId: NGAJI_CHANNEL, schedule: { at: sahur, allowWhileIdle: true }, isExactNotification: exact })
        if (t.maghrib > now)
          out.push({ id: 100000 + d * 10 + 9, title: 'Waktunya berbuka', body: 'Segerakan berbuka. Dzahabazh zhoma\'u wabtallatil \'uruuqu wa tsabatal ajru in syaa Allah.', channelId: NGAJI_CHANNEL, schedule: { at: t.maghrib, allowWhileIdle: true }, isExactNotification: exact })
      }
    }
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
  await ensureChannels(soundById(useSettings.getState().notifSound))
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

let socialReady: Promise<void> | null = null

async function nativePicker() {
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
}

/** Google sign-in inside the app. */
export async function nativeGoogleSignIn() {
  if (platform === 'android' && GOOGLE_WEB_CLIENT_ID) {
    try {
      await nativePicker()
      return
    } catch (e) {
      const msg = String((e as Error)?.message ?? e)
      // The user closed the picker: stay on the welcome screen.
      if (/cancel/i.test(msg)) throw new Error('Login dibatalkan')
      // Picker not set up right for this build (Google answers "[16] Account reauth failed"
      // or "[10] developer error"): fall back to the browser flow so the user can still sign in.
      console.warn('native Google sign-in failed, using browser', msg)
    }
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

  const onUrl = (url: string) => {
    const r = parseOpenUrl(url)
    if (r) openRoute(r)
    else void handleAuthUrl(url)
  }
  App.addListener('appUrlOpen', ({ url }) => onUrl(url))
  App.getLaunchUrl().then((l) => { if (l?.url) onUrl(l.url) }).catch(() => {})
  App.addListener('backButton', ({ canGoBack }) => {
    if (canGoBack) window.history.back()
    else App.minimizeApp()
  })
  // Prayer times shift daily: top the schedule up whenever the app comes back.
  App.addListener('resume', () => {
    void scheduleReminders()
    if (platform === 'android') void applyWidgetActions()
  })
  if (platform === 'android') void applyWidgetActions()
  let last = ''
  const key = () => {
    const s = useSettings.getState()
    return JSON.stringify([s.notify, s.place, s.ngajiTime, s.notifSound, s.puasa])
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
