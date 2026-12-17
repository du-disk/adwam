// Supabase Edge Function: called every minute by pg_cron.
// Sends Web Push reminders for prayer times and the daily ngaji reminder.
import { createClient } from 'npm:@supabase/supabase-js@2'
import { CalculationMethod, Coordinates, Madhab, PrayerTimes } from 'npm:adhan@4'
import webpush from 'npm:web-push@3'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const VAPID_PUBLIC = Deno.env.get('VAPID_PUBLIC_KEY')!
const VAPID_PRIVATE = Deno.env.get('VAPID_PRIVATE_KEY')!
const VAPID_SUBJECT = Deno.env.get('VAPID_SUBJECT') ?? 'mailto:admin@example.com'

webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC, VAPID_PRIVATE)

const LABEL: Record<string, string> = { subuh: 'Subuh', dzuhur: 'Dzuhur', ashar: 'Ashar', maghrib: 'Maghrib', isya: 'Isya' }

// Same parameters as the app (src/lib/prayer.ts): Kemenag RI.
function kemenagParams() {
  const p = CalculationMethod.Other()
  p.fajrAngle = 20
  p.ishaAngle = 18
  p.madhab = Madhab.Shafi
  p.adjustments = { fajr: 2, sunrise: -2, dhuhr: 2, asr: 2, maghrib: 2, isha: 2 }
  return p
}

function localParts(now: Date, tz: string) {
  const f = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false })
  const p = Object.fromEntries(f.formatToParts(now).map((x) => [x.type, x.value]))
  const hour = p.hour === '24' ? '00' : p.hour
  return { date: `${p.year}-${p.month}-${p.day}`, y: +p.year, m: +p.month, d: +p.day, hhmm: `${hour}:${p.minute}` }
}

const sameMinute = (a: Date, b: Date) => Math.floor(a.getTime() / 60_000) === Math.floor(b.getTime() / 60_000)

interface Pref {
  user_id: string
  lat: number
  lng: number
  place_name: string | null
  tz: string
  notify: Record<string, boolean>
  ngaji_time: string
  next_lesson: string | null
}

Deno.serve(async (req) => {
  if (req.headers.get('Authorization') !== `Bearer ${SERVICE_KEY}`) return new Response('unauthorized', { status: 401 })
  const db = createClient(SUPABASE_URL, SERVICE_KEY)
  const now = new Date()

  const { data: prefs, error } = await db.from('reminder_prefs').select('*')
  if (error) return new Response(error.message, { status: 500 })

  const due: { user_id: string; key: string; title: string; body: string; url: string; tag: string }[] = []
  for (const p of (prefs ?? []) as Pref[]) {
    const lp = localParts(now, p.tz || 'Asia/Jakarta')
    const pt = new PrayerTimes(new Coordinates(p.lat, p.lng), new Date(lp.y, lp.m - 1, lp.d), kemenagParams())
    const times: Record<string, Date> = { subuh: pt.fajr, dzuhur: pt.dhuhr, ashar: pt.asr, maghrib: pt.maghrib, isya: pt.isha }
    for (const [k, t] of Object.entries(times)) {
      if (p.notify?.[k] !== false && sameMinute(t, now)) {
        due.push({ user_id: p.user_id, key: `${lp.date}:${k}`, title: `Waktu ${LABEL[k]}`, body: `Sudah masuk waktu sholat ${LABEL[k]}${p.place_name ? ` untuk ${p.place_name}` : ''}.`, url: '/sholat', tag: `sholat-${k}` })
      }
    }
    if (p.notify?.ngaji !== false && p.ngaji_time === lp.hhmm) {
      due.push({ user_id: p.user_id, key: `${lp.date}:ngaji`, title: 'Waktunya ngaji', body: p.next_lesson ? `Lanjut ${p.next_lesson}. Sedikit tapi rutin.` : 'Yuk lanjut pelajaran hari ini, beberapa menit saja.', url: '/belajar/lanjut', tag: 'ngaji' })
    }
  }
  if (!due.length) return Response.json({ sent: 0 })

  // dedupe: skip anything already sent
  const { data: inserted } = await db
    .from('reminder_sent')
    .upsert(due.map((d) => ({ user_id: d.user_id, key: d.key })), { onConflict: 'user_id,key', ignoreDuplicates: true })
    .select('user_id, key')
  const fresh = new Set((inserted ?? []).map((r: { user_id: string; key: string }) => `${r.user_id}|${r.key}`))
  const toSend = due.filter((d) => fresh.has(`${d.user_id}|${d.key}`))

  const users = [...new Set(toSend.map((d) => d.user_id))]
  const { data: subs } = users.length ? await db.from('push_subscriptions').select('*').in('user_id', users) : { data: [] }
  let sent = 0
  const gone: string[] = []
  await Promise.all(
    toSend.flatMap((d) =>
      (subs ?? [])
        .filter((s: { user_id: string }) => s.user_id === d.user_id)
        .map(async (s: { endpoint: string; p256dh: string; auth: string }) => {
          try {
            await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify({ title: d.title, body: d.body, url: d.url, tag: d.tag }), { TTL: 600 })
            sent++
          } catch (e) {
            const code = (e as { statusCode?: number }).statusCode
            if (code === 404 || code === 410) gone.push(s.endpoint)
          }
        }),
    ),
  )
  if (gone.length) await db.from('push_subscriptions').delete().in('endpoint', gone)
  // keep the log small
  await db.from('reminder_sent').delete().lt('sent_at', new Date(now.getTime() - 3 * 86_400_000).toISOString())
  return Response.json({ sent, removed: gone.length })
})
