import { useSettings } from '../state/settings'
import { supabase } from './supabase'
import { isNative, scheduleReminders } from './native'

const VAPID = import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined

export function pushSupported() {
  return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
}

/** iOS only allows Web Push for PWAs added to the Home Screen (iOS 16.4+). */
export function isStandalone() {
  return window.matchMedia('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true
}

export function isIOS() {
  return /iphone|ipad|ipod/i.test(navigator.userAgent)
}

function b64ToUint8(b64: string) {
  const pad = '='.repeat((4 - (b64.length % 4)) % 4)
  const raw = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from(raw, (c) => c.charCodeAt(0))
}

export async function enablePush(): Promise<'ok' | 'denied' | 'unsupported' | 'no-server'> {
  // In the Android / iOS app reminders are local notifications scheduled on the phone.
  if (isNative) return scheduleReminders(true)
  if (!pushSupported()) return 'unsupported'
  const perm = await Notification.requestPermission()
  if (perm !== 'granted') return 'denied'
  if (!supabase || !VAPID) return 'no-server'
  const reg = await navigator.serviceWorker.ready
  const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToUint8(VAPID) }))
  const json = sub.toJSON()
  const { data: u } = await supabase.auth.getUser()
  if (!u.user) return 'no-server'
  await supabase.from('push_subscriptions').upsert({ endpoint: json.endpoint, user_id: u.user.id, p256dh: json.keys?.p256dh, auth: json.keys?.auth, user_agent: navigator.userAgent }, { onConflict: 'endpoint' })
  await syncReminderPrefs()
  return 'ok'
}

/** Mirror the reminder-relevant settings to the server so the cron job can schedule pushes. */
export async function syncReminderPrefs(nextLessonLabel?: string) {
  if (!supabase) return
  const { data: u } = await supabase.auth.getUser()
  if (!u.user) return
  const s = useSettings.getState()
  await supabase.from('reminder_prefs').upsert({
    user_id: u.user.id,
    lat: s.place.lat,
    lng: s.place.lng,
    place_name: s.place.name,
    tz: Intl.DateTimeFormat().resolvedOptions().timeZone,
    notify: s.notify,
    ngaji_time: s.ngajiTime,
    ...(nextLessonLabel ? { next_lesson: nextLessonLabel } : {}),
    updated_at: new Date().toISOString(),
  })
}
