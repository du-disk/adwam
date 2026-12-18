import { useLiveQuery } from 'dexie-react-hooks'
import { useNavigate } from 'react-router'
import type { ContentItem } from '../content/types'
import { useAppConfig } from '../lib/config'
import { db, today } from '../lib/db'
import { useNow, usePrayerTimes, useStreak, useToday } from '../lib/hooks'
import { useLessons } from '../lib/learn'
import { DEMO } from '../lib/supabase'
import { useAuth } from '../state/auth'
import { useSettings } from '../state/settings'
import Adwam from './Adwam.jsx'
import { Frame } from './Frame'
import { Coach } from './Coach'
import './proto.css'

function mondayOf(d: Date) {
  const m = new Date(d)
  m.setHours(12, 0, 0, 0)
  m.setDate(m.getDate() - ((m.getDay() + 6) % 7))
  return m
}

/** Collects the real data and hands it to the prototype screens. */
export default function Live() {
  const now = useNow(1000)
  const settings = useSettings()
  const { place, times, next } = usePrayerTimes(now)
  const date = today(now)
  const mon = today(mondayOf(now))
  const prayerWeek = useLiveQuery(() => db.prayer_log.where('date').between(mon, date, true, true).toArray(), [mon, date]) ?? []
  const act = useToday()
  const { streak, rows: activity } = useStreak()
  const { lessons, progress, done } = useLessons()
  const sedekah = useLiveQuery(() => db.sedekah.filter((s) => !s.deleted).toArray(), []) ?? []
  const plan = useLiveQuery(async () => (await db.kurban_plan.get('plan')) ?? null, [])
  const deposits = useLiveQuery(() => db.kurban_deposit.filter((d) => !d.deleted).toArray(), []) ?? []
  const readKeys = (useLiveQuery(() => db.read_ayah.toCollection().primaryKeys(), []) ?? []) as number[]
  const manual = useLiveQuery(async () => ((await db.meta.get('manual:' + date))?.value as Record<string, boolean>) ?? {}, [date]) ?? {}
  const content = useLiveQuery(() => db.content.toArray(), []) ?? []
  const auth = useAuth()
  const cfg = useAppConfig()
  const navigate = useNavigate()

  const visible = content.filter((c) => DEMO || c.status === 'published').sort((a, b) => a.sort - b.sort)
  const byId = new Map<string, ContentItem>(visible.map((c) => [c.id, c]))

  const d = {
    now,
    date,
    settings,
    place,
    times,
    next,
    prayerWeek: prayerWeek.filter((r) => !r.deleted && r.done),
    act,
    streak,
    activity,
    lessons: lessons ?? [],
    lessonsLoaded: !!lessons,
    progress,
    done,
    sedekah,
    plan,
    deposits,
    readKeys,
    manual,
    content: visible,
    byId,
    profile: auth.profile,
    signOut: auth.signOut,
    setRole: auth.setDemoRole,
    coffee: cfg,
    navigate,
    demo: DEMO,
  }
  return (
    <Frame>
      <Adwam d={d} />
      <Coach />
    </Frame>
  )
}
