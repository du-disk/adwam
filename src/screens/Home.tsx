import { useLiveQuery } from 'dexie-react-hooks'
import { motion } from 'motion/react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { DzikirArt, Icon, KiblatArt, MosqueSilhouette, MushafArt, SedekahArt } from '../components/Icon'
import { ReviewBadge, Ring, SourceChips, toast, vibrate } from '../components/ui'
import type { DzikirData } from '../content/types'
import { useContent } from '../lib/content'
import { db, today } from '../lib/db'
import { kurbanPlan, rupiahShort } from '../lib/habits'
import { hijriLabel, nextIdulAdha } from '../lib/hijri'
import { usePrayerLog, usePrayerTimes, useNow, useStreak, useToday, weekDays } from '../lib/hooks'
import { nextLesson, useLessons } from '../lib/learn'
import { PRAYER_LABEL, WAJIB, countdown, hhmm, type WajibKey } from '../lib/prayer'
import { useAuth } from '../state/auth'
import { useSettings } from '../state/settings'

/* Calm, muted sky per prayer (from prototype v5): [gradient stops], sun colour, sun position 0..1, stars */
const SKY: Record<WajibKey, { g: [string, string, string]; sun: string; t: number; stars: number }> = {
  subuh: { g: ['#3A4358', '#5E6175', '#776D79'], sun: '#EBD9C6', t: 0.06, stars: 0.8 },
  dzuhur: { g: ['#3C5966', '#527280', '#5F7D88'], sun: '#F0E9D2', t: 0.5, stars: 0 },
  ashar: { g: ['#3C5050', '#5D6558', '#72705D'], sun: '#EAD7AE', t: 0.72, stars: 0.15 },
  maghrib: { g: ['#433D4E', '#67575C', '#786360'], sun: '#E8C9AE', t: 0.96, stars: 0.5 },
  isya: { g: ['#1F2833', '#29323E', '#323D4A'], sun: '#DCE2E8', t: 1.04, stars: 1 },
}

function mix(a: string, b: string, t: number) {
  const pa = a.match(/\w\w/g)!.map((h) => parseInt(h, 16))
  const pb = b.match(/\w\w/g)!.map((h) => parseInt(h, 16))
  return '#' + pa.map((v, i) => Math.round(v + (pb[i] - v) * t).toString(16).padStart(2, '0')).join('')
}

function greeting(h: number) {
  if (h < 11) return 'Selamat pagi'
  if (h < 15) return 'Selamat siang'
  if (h < 18) return 'Selamat sore'
  return 'Selamat malam'
}

function PrayerHero() {
  const now = useNow()
  const { times, next, place } = usePrayerTimes(now)
  const { profile } = useAuth()
  const nav = useNavigate()
  const car = useRef<HTMLDivElement>(null)
  const nextIdx = WAJIB.indexOf(next.key)
  const [pos, setPos] = useState(nextIdx)
  useEffect(() => {
    car.current?.scrollTo({ left: nextIdx * car.current.clientWidth })
  }, [nextIdx])

  const i0 = Math.floor(pos)
  const i1 = Math.min(WAJIB.length - 1, i0 + 1)
  const f = pos - i0
  const A = SKY[WAJIB[i0]]
  const B = SKY[WAJIB[i1]]
  const bg = `linear-gradient(170deg, ${mix(A.g[0], B.g[0], f)} 0%, ${mix(A.g[1], B.g[1], f)} 60%, ${mix(A.g[2], B.g[2], f)} 100%)`
  const sunT = A.t + (B.t - A.t) * f
  const stars = A.stars + (B.stars - A.stars) * f
  const sunCol = mix(A.sun, B.sun, f)
  const name = profile?.name?.split(' ')[0] ?? 'Sahabat'

  return (
    <div className="relative -mx-4 -mt-[calc(56px+env(safe-area-inset-top))] h-[392px] overflow-hidden" style={{ background: bg }}>
      <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 390 392" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        {[
          [40, 120, 1.4],
          [120, 150, 1],
          [230, 110, 1.6],
          [350, 140, 1.2],
          [300, 70, 1],
          [80, 60, 1.3],
        ].map(([x, y, r], k) => (
          <circle key={k} cx={x} cy={y} r={r} fill="#fff" opacity={stars} className="twinkle" style={{ animationDelay: `${k * 0.4}s` }} />
        ))}
        <path d="M225 225A70 70 0 0 1 365 225" fill="none" stroke="rgba(255,255,255,.35)" strokeWidth="2" strokeDasharray="4 7" />
        <circle cx={295 - 70 * Math.cos(Math.PI * sunT)} cy={225 - 70 * Math.sin(Math.PI * Math.min(1, sunT))} r="30" fill={sunCol} opacity=".25" className="twinkle" />
        <circle cx={295 - 70 * Math.cos(Math.PI * sunT)} cy={225 - 70 * Math.sin(Math.PI * Math.min(1, sunT))} r="15" fill={sunCol} />
      </svg>
      <MosqueSilhouette className="pointer-events-none absolute inset-x-0 bottom-0 h-[100px] w-full" />

      <div className="absolute inset-x-5 top-[calc(18px+env(safe-area-inset-top))] z-10 flex items-start justify-between text-white">
        <div>
          <div className="text-[13px] font-semibold opacity-85">
            {greeting(now.getHours())} · {hijriLabel(now)}
          </div>
          <div className="text-[17px] font-bold">Assalamu'alaikum, {name}</div>
        </div>
        <button onClick={() => nav('/profil')} aria-label="Buka profil" className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-white/20 text-[16px] font-bold text-white backdrop-blur">
          {profile?.avatar_url ? <img src={profile.avatar_url} alt="" className="h-full w-full object-cover" /> : name[0]}
        </button>
      </div>

      <div
        ref={car}
        className="no-scrollbar relative flex h-full snap-x snap-mandatory overflow-x-auto"
        onScroll={(e) => setPos(e.currentTarget.scrollLeft / e.currentTarget.clientWidth)}
      >
        {WAJIB.map((k, i) => {
          const isNext = i === nextIdx
          const passed = i <= next.currentIndex && next.key !== 'subuh'
          const d = Math.abs(pos - i)
          return (
            <div key={k} className="relative h-full w-full shrink-0 snap-start text-white">
              <div className="absolute inset-x-5 bottom-[58px]" style={{ opacity: 1 - Math.min(1, d) * 0.8, transform: `translateY(${d * 14}px)` }}>
                <div className="text-[14px] font-semibold opacity-90">{isNext ? 'Sholat berikutnya' : passed ? 'Sudah masuk waktu' : 'Nanti'} · {place.name}</div>
                <div className="mt-1 text-[56px] leading-[1.05] font-extrabold tracking-[-0.035em]">{PRAYER_LABEL[k]}</div>
                <div className="mt-1.5 flex items-center gap-2.5">
                  <span className="text-[22px] font-bold tabular-nums">{hhmm(times[k])}</span>
                  {isNext && <span className="rounded-full bg-black/30 px-3 py-1 text-[14px] font-bold tabular-nums">dalam {countdown(next.at.getTime() - now.getTime())}</span>}
                </div>
              </div>
            </div>
          )
        })}
      </div>
      <div className="absolute inset-x-0 bottom-6 flex justify-center gap-1.5">
        {WAJIB.map((k, i) => (
          <button
            key={k}
            aria-label={PRAYER_LABEL[k]}
            onClick={() => car.current?.scrollTo({ left: i * car.current.clientWidth, behavior: 'smooth' })}
            className="h-1.5 rounded-full bg-white transition-all"
            style={{ width: Math.round(pos) === i ? 18 : 6, opacity: Math.round(pos) === i ? 1 : 0.5 }}
          />
        ))}
      </div>
    </div>
  )
}

function QuickTiles({ dzikirPct }: { dzikirPct: number }) {
  const nav = useNavigate()
  const tiles = [
    { label: 'Kiblat', to: '/sholat/kiblat', bg: '#ECEAF0', art: <KiblatArt /> },
    { label: 'Dzikir', to: '/sholat/dzikir', bg: '#E6EDE8', art: <DzikirArt value={dzikirPct} /> },
    { label: 'Sedekah', to: '/catatan?tab=sedekah', bg: '#F2EDE2', art: <SedekahArt /> },
    { label: 'Khatam', to: '/quran/lanjut', bg: '#E9EEF2', art: <MushafArt /> },
  ]
  return (
    <div className="grid grid-cols-4 gap-2">
      {tiles.map((t) => (
        <button key={t.label} onClick={() => nav(t.to)} className="flex flex-col items-center gap-[7px] text-[13px] font-bold">
          <motion.span layoutId={`tile-${t.label}`} className="flex h-16 w-16 items-center justify-center rounded-[22px] border border-black/5 shadow-[0_4px_12px_rgba(30,50,40,.06)]" style={{ background: t.bg }}>
            {t.art}
          </motion.span>
          {t.label}
        </button>
      ))}
    </div>
  )
}

function TodayTargets() {
  const day = useToday()
  const { done, toggle } = usePrayerLog()
  const { dailyMinutes } = useSettings()
  const nav = useNavigate()
  const sedekahToday = useLiveQuery(() => db.sedekah.where('date').equals(today()).filter((s) => !s.deleted).count(), []) ?? 0
  const wajibDone = WAJIB.filter((k) => done.has(k)).length
  const ayatTarget = 10
  const rows = [
    { key: 'sholat', label: 'Sholat 5 waktu', color: '#2F6F5A', pct: wajibDone / 5, value: `${wajibDone}/5`, act: () => nav('/sholat') },
    { key: 'belajar', label: `Belajar ${dailyMinutes} menit`, color: '#5E8C78', pct: day.learn_minutes / dailyMinutes, value: `${day.learn_minutes}/${dailyMinutes} mnt`, act: () => nav('/belajar/lanjut') },
    { key: 'tilawah', label: `Tilawah ${ayatTarget} ayat`, color: '#B8975A', pct: day.ayat / ayatTarget, value: `${Math.min(day.ayat, ayatTarget)}/${ayatTarget}`, act: () => nav('/quran/lanjut') },
    { key: 'dzikir', label: "Dzikir ba'da sholat", color: '#7FA996', pct: day.dzikir_bada / 5, value: `${day.dzikir_bada}/5`, act: () => nav('/sholat/dzikir') },
    { key: 'sedekah', label: 'Sedekah hari ini', color: '#C4A877', pct: sedekahToday > 0 ? 1 : 0, value: sedekahToday > 0 ? 'tercatat' : 'belum', act: () => nav('/catatan?tab=sedekah&add=1') },
  ]
  const overall = rows.reduce((a, r) => a + Math.min(1, r.pct), 0) / rows.length

  return (
    <div className="card p-5">
      <div className="flex items-baseline justify-between">
        <div className="text-[20px] font-extrabold tracking-[-0.02em]">Target hari ini</div>
        <div className="text-[13px] font-semibold text-muted">{rows.filter((r) => r.pct >= 1).length} dari 5</div>
      </div>
      <div className="mt-4 flex items-center gap-5">
        <Ring pct={overall} size={112} stroke={11}>
          <div className="text-[24px] font-extrabold tabular-nums">{Math.round(overall * 100)}%</div>
          <div className="text-[11px] font-semibold text-muted">tercapai</div>
        </Ring>
        <div className="flex flex-1 flex-col gap-1">
          {rows.slice(0, 3).map((r) => (
            <Row key={r.key} r={r} />
          ))}
        </div>
      </div>
      <div className="mt-2 flex flex-col gap-1">
        {rows.slice(3).map((r) => (
          <Row key={r.key} r={r} />
        ))}
      </div>
      {wajibDone < 5 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {WAJIB.map((k) => (
            <button
              key={k}
              onClick={async () => {
                vibrate(6)
                const on = await toggle(k)
                if (on) toast(`${PRAYER_LABEL[k]} tercatat. Alhamdulillah`)
              }}
              className={`h-9 rounded-full border px-3 text-[13px] font-bold ${done.has(k) ? 'pop border-emerald bg-mint text-emerald-dark' : 'border-line bg-surface'}`}
            >
              {done.has(k) && '✓ '}
              {PRAYER_LABEL[k]}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function Row({ r }: { r: { label: string; color: string; pct: number; value: string; act: () => void } }) {
  const ok = r.pct >= 1
  return (
    <button onClick={r.act} className="flex w-full items-center gap-3 rounded-2xl py-1.5 text-left">
      <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: r.color }} />
      <div className="min-w-0 flex-1">
        <div className="flex justify-between text-[14px] font-semibold">
          <span className={ok ? 'text-muted' : ''}>{r.label}</span>
          <span className={`text-[12px] tabular-nums ${ok ? 'pop text-emerald' : 'text-muted'}`}>{r.value}</span>
        </div>
        <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-line">
          <motion.div className="h-full rounded-full" style={{ background: r.color }} initial={{ width: 0 }} animate={{ width: `${Math.min(100, r.pct * 100)}%` }} transition={{ type: 'spring', stiffness: 80, damping: 18 }} />
        </div>
      </div>
    </button>
  )
}

function LessonCard() {
  const { lessons, done } = useLessons()
  const startTahap = useSettings((s) => s.startTahap)
  const l = nextLesson(lessons, done, startTahap)
  if (!lessons) return null
  if (!l)
    return (
      <Link to="/belajar" className="card block p-5 text-[15px] font-semibold">
        {lessons.length ? 'MasyaAllah, semua pelajaran selesai. Ulangi kapan saja.' : 'Materi belajar sedang diperiksa ustadz.'}
      </Link>
    )
  const d = l.data!
  return (
    <Link to={`/belajar/${l.id}`} className="card relative flex items-center gap-4 overflow-hidden p-4">
      <motion.div layoutId="lesson-hero" className="flex h-[76px] w-[76px] shrink-0 items-center justify-center rounded-[22px] bg-mint">
        <span className="ar text-[40px] leading-none text-emerald">{d.units[0]?.ar ?? 'ب'}</span>
      </motion.div>
      <div className="min-w-0 flex-1">
        <div className="text-[11px] font-bold tracking-[0.06em] text-green">LANJUT BELAJAR · TAHAP {d.tahap}</div>
        <div className="truncate text-[18px] font-extrabold">{l.title}</div>
        <div className="mt-1 flex items-center gap-2 text-[13px] text-muted">
          <span className="ar text-[18px] leading-none">{d.units.slice(0, 4).map((u) => u.ar).join(' ')}</span>
          <span>· {d.minutes} menit</span>
        </div>
      </div>
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-emerald text-white">
        <Icon name="play" size={18} fillOpacity={1} />
      </div>
    </Link>
  )
}

function StreakCard() {
  const { streak, rows } = useStreak()
  const [flip, setFlip] = useState(false)
  const hadith = useContent('hadith', 'motivasi')?.find((h) => h.id === 'hadith.adwamuha')
  const week = weekDays(rows)
  return (
    <button onClick={() => setFlip((f) => !f)} className="card relative min-h-[178px] w-full overflow-hidden p-5 text-left" aria-label="Istiqamah, ketuk untuk motivasi">
      <motion.div animate={{ rotateY: flip ? 180 : 0, opacity: flip ? 0 : 1 }} transition={{ duration: 0.45 }} style={{ backfaceVisibility: 'hidden' }}>
        <div className="flex items-baseline justify-between">
          <div className="text-[13px] font-bold tracking-[0.06em] text-muted uppercase">Istiqamah</div>
          <div className="text-[12px] text-faint">Terbaik {streak.best} hari</div>
        </div>
        <div className="mt-1 text-[40px] font-extrabold tracking-[-0.03em] tabular-nums">
          {streak.current} <span className="text-[16px] font-bold text-muted">hari</span>
        </div>
        <div className="mt-3 grid grid-cols-7 gap-1.5">
          {week.map((w) => (
            <div key={w.date} className="flex flex-col items-center gap-1">
              <span className={`h-7 w-7 rounded-full ${w.active ? 'pop bg-green' : w.isToday ? 'border-2 border-dashed border-sage' : 'bg-line'}`} />
              <span className={`text-[11px] font-bold ${w.isToday ? 'text-ink' : 'text-faint'}`}>{w.label}</span>
            </div>
          ))}
        </div>
      </motion.div>
      <motion.div
        className="absolute inset-0 flex flex-col justify-center gap-2 bg-emerald-dark p-5 text-white"
        initial={false}
        animate={{ rotateY: flip ? 0 : -180, opacity: flip ? 1 : 0 }}
        transition={{ duration: 0.45 }}
        style={{ backfaceVisibility: 'hidden' }}
      >
        {hadith ? (
          <>
            <div className="text-[11px] font-bold tracking-[0.1em] text-sand">ADWAMUHA</div>
            <div className="text-[16px] leading-snug font-semibold">"{hadith.translation}"</div>
            <div className="[&_a]:border-white/20 [&_a]:bg-white/10 [&_a]:text-white [&_span]:text-white">
              <SourceChips sources={hadith.sources} />
            </div>
          </>
        ) : (
          <div className="text-[15px] font-semibold">Sedikit demi sedikit, yang penting rutin.</div>
        )}
      </motion.div>
    </button>
  )
}

function AyatCard() {
  const ayat = useContent('ayat', 'motivasi')
  const idx = useMemo(() => Math.floor(Date.now() / 86_400_000), [])
  if (!ayat?.length) return null
  const a = ayat[idx % ayat.length]
  return (
    <div className="card flex flex-col gap-3 p-5">
      <div className="flex items-center justify-between">
        <div className="text-[12px] font-bold tracking-[0.06em] text-muted uppercase">Ayat hari ini</div>
        <ReviewBadge item={a} />
      </div>
      <div className="ar text-right text-[28px] text-ink">{a.arabic}</div>
      <div className="text-[15px] leading-relaxed">{a.translation}</div>
      {a.body && <div className="text-[14px] text-muted">{a.body}</div>}
      <SourceChips sources={a.sources} />
    </div>
  )
}

function NotesSummary() {
  const hide = useSettings((s) => s.hideAmounts)
  const month = today().slice(0, 7)
  const sedekah = useLiveQuery(() => db.sedekah.filter((s) => !s.deleted && s.date.startsWith(month)).toArray(), [month]) ?? []
  const plan = useLiveQuery(() => db.kurban_plan.get('plan'), [])
  const deposits = useLiveQuery(() => db.kurban_deposit.filter((d) => !d.deleted).toArray(), []) ?? []
  const saved = deposits.reduce((a, d) => a + d.amount, 0)
  const kp = plan && !plan.deleted ? kurbanPlan(plan.target, saved, new Date(plan.eid_date)) : null
  return (
    <div className="grid grid-cols-2 gap-3">
      <Link to="/catatan?tab=sedekah" className="card p-4">
        <div className="text-[12px] font-bold text-muted">Sedekah bulan ini</div>
        <div className="mt-1 text-[20px] font-extrabold tabular-nums">{rupiahShort(sedekah.reduce((a, s) => a + s.amount, 0), hide)}</div>
        <div className="text-[12px] text-faint">{sedekah.length} catatan</div>
      </Link>
      <Link to="/catatan?tab=kurban" className="card p-4">
        <div className="text-[12px] font-bold text-muted">Tabungan kurban</div>
        {kp ? (
          <>
            <div className="mt-1 text-[20px] font-extrabold tabular-nums">{kp.pct}%</div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-line">
              <div className="h-full rounded-full bg-gold" style={{ width: `${kp.pct}%` }} />
            </div>
          </>
        ) : (
          <div className="mt-1 text-[14px] font-semibold text-green">Buat rencana → </div>
        )}
        <div className="mt-1 text-[12px] text-faint">Idul Adha ~{nextIdulAdha().toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}</div>
      </Link>
    </div>
  )
}

function WelcomeBack() {
  const { streak } = useStreak()
  if (!(streak.away >= 2 && streak.away !== Infinity)) return null
  return (
    <div className="card flex items-center gap-3 bg-mint p-4 text-[15px] font-semibold text-emerald-dark">
      <Icon name="lantern" className="shrink-0" />
      <span>Selamat datang lagi. Yuk lanjut dari pelajaran terakhir, pelan-pelan saja.</span>
    </div>
  )
}

export default function Home() {
  const day = useToday()
  return (
    <div className="h-full overflow-y-auto no-scrollbar">
      <div className="mx-auto max-w-[560px] px-4 pt-[calc(56px+env(safe-area-inset-top))] pb-[140px]">
        <PrayerHero />
        <div className="stagger relative z-10 -mt-3 flex flex-col gap-4 rounded-t-[28px] bg-bg pt-5">
          <WelcomeBack />
          <QuickTiles dzikirPct={Math.min(100, day.dzikir_bada * 20)} />
          <TodayTargets />
          <LessonCard />
          <StreakCard />
          <AyatCard />
          <NotesSummary />
          <DzikirHint />
        </div>
      </div>
    </div>
  )
}

function DzikirHint() {
  const pp = useContent<DzikirData>('dzikir', 'pagi-petang')
  const h = new Date().getHours()
  if (!pp?.length) return null
  const pagi = h < 12
  return (
    <Link to="/sholat/pagi-petang" className="card flex items-center gap-4 p-4">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-cream text-gold-dark">
        <Icon name={pagi ? 'subuh' : 'maghrib'} />
      </div>
      <div className="flex-1">
        <div className="text-[16px] font-bold">Dzikir {pagi ? 'pagi' : 'petang'}</div>
        <div className="text-[13px] text-muted">{pp.length} bacaan · {pagi ? 'setelah Subuh' : 'setelah Ashar'}</div>
      </div>
      <Icon name="chevron" className="text-faint" />
    </Link>
  )
}
