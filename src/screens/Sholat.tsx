import { motion } from 'motion/react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import { Icon, KaabaMark, type IconName } from '../components/Icon'
import { AwaitingReview, ReviewBadge, Ring, Screen, SectionLabel, Segmented, SourceChips, Toggle, toast, vibrate } from '../components/ui'
import type { ContentItem, DzikirData } from '../content/types'
import { useContent } from '../lib/content'
import { bumpActivity, usePrayerLog, usePrayerTimes, useNow, useToday } from '../lib/hooks'
import { PRAYER_LABEL, WAJIB, countdown, hhmm, lastThird, qiblaDirection, type PrayerKey } from '../lib/prayer'
import { useSettings } from '../state/settings'
import { LocationPicker } from './LocationPicker'

const ORDER: PrayerKey[] = ['subuh', 'terbit', 'dzuhur', 'ashar', 'maghrib', 'isya']

export function Jadwal() {
  const now = useNow()
  const { times, next, place } = usePrayerTimes(now)
  const { done, toggle } = usePrayerLog()
  const { notify, set } = useSettings()
  const [pick, setPick] = useState(false)
  const sunnah = useContent<{ key: string; rakaat: string; when: string }>('sunnah')

  return (
    <Screen
      title="Sholat"
      subtitle={
        <button onClick={() => setPick(true)} className="inline-flex items-center gap-1 font-semibold text-green">
          <Icon name="pin" size={15} /> {place.name}
        </button>
      }
    >
      <div className="card overflow-hidden bg-night p-5 text-white">
        <div className="text-[13px] font-semibold text-[#CFE0D8]">Berikutnya</div>
        <div className="flex items-end justify-between">
          <div className="text-[40px] font-extrabold tracking-[-0.03em]">{PRAYER_LABEL[next.key]}</div>
          <div className="pb-2 text-[22px] font-bold tabular-nums">{hhmm(next.at)}</div>
        </div>
        <div className="mt-1 text-[15px] font-semibold text-sand tabular-nums">dalam {countdown(next.at.getTime() - now.getTime())}</div>
        <PrayerArc times={times} now={now} />
      </div>

      <div className="card divide-y divide-line">
        {ORDER.map((k) => {
          const isNext = k === next.key
          const wajib = k !== 'terbit'
          const isDone = done.has(k)
          const passed = times[k] <= now && !isNext
          return (
            <div key={k} className={`flex items-center gap-3 px-4 py-3 ${isNext ? 'bg-mint/60' : ''}`}>
              <span className={`flex h-10 w-10 items-center justify-center rounded-2xl ${isNext ? 'bg-green text-white' : isDone ? 'bg-mint-2 text-green' : 'bg-soft text-muted'}`}>
                <Icon name={k as IconName} size={20} />
              </span>
              <div className="flex-1">
                <div className="text-[16px] font-bold">{PRAYER_LABEL[k]}</div>
                <div className={`text-[12px] ${isNext ? 'font-semibold text-green' : 'text-muted'}`}>
                  {isNext ? `Berikutnya · dalam ${countdown(next.at.getTime() - now.getTime())}` : isDone ? 'Sudah sholat · alhamdulillah' : wajib && passed ? 'Sudah masuk waktu' : wajib ? 'Nanti' : 'Matahari terbit'}
                </div>
              </div>
              <div className="text-[17px] font-bold tabular-nums">{hhmm(times[k])}</div>
              {wajib && (
                <>
                  <button
                    aria-label={`Pengingat ${PRAYER_LABEL[k]} ${notify[k as keyof typeof notify] ? 'nyala' : 'mati'}`}
                    onClick={() => set({ notify: { ...notify, [k]: !notify[k as keyof typeof notify] } })}
                    className={`flex h-9 w-9 items-center justify-center rounded-full ${notify[k as keyof typeof notify] ? 'text-green' : 'text-faint opacity-50'}`}
                  >
                    <Icon name="bell" size={19} />
                  </button>
                  <button
                    aria-label={`Tandai ${PRAYER_LABEL[k]} sudah`}
                    aria-pressed={isDone}
                    disabled={!passed && !isDone}
                    onClick={async () => {
                      vibrate(6)
                      if (await toggle(k)) toast(`${PRAYER_LABEL[k]} tercatat`)
                    }}
                    className={`flex h-9 w-9 items-center justify-center rounded-full border-2 disabled:opacity-30 ${isDone ? 'pop border-green bg-green text-white' : 'border-line'}`}
                  >
                    {isDone && <Icon name="check" size={18} strokeWidth={3} />}
                  </button>
                </>
              )}
            </div>
          )
        })}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Link to="/sholat/kiblat" className="card flex flex-col gap-2 p-4">
          <Icon name="compass" className="text-[#6B2FB0]" />
          <div className="text-[16px] font-bold">Arah kiblat</div>
          <div className="text-[13px] text-muted">{Math.round(qiblaDirection(place))}° dari utara</div>
        </Link>
        <Link to="/sholat/dzikir" className="card flex flex-col gap-2 p-4">
          <Icon name="ring" className="text-sage" />
          <div className="text-[16px] font-bold">Dzikir ba'da sholat</div>
          <div className="text-[13px] text-muted">33 · 33 · 33 + 1</div>
        </Link>
        <Link to="/sholat/pagi-petang" className="card col-span-2 flex items-center gap-3 p-4">
          <Icon name="subuh" className="text-gold-dark" />
          <div className="flex-1">
            <div className="text-[16px] font-bold">Dzikir pagi petang</div>
            <div className="text-[13px] text-muted">Rujukan: buku Ustadz Yazid bin Abdul Qadir Jawas</div>
          </div>
          <Icon name="chevron" className="text-faint" />
        </Link>
      </div>

      <SectionLabel>Sholat sunnah</SectionLabel>
      {sunnah === undefined ? null : sunnah.length === 0 ? (
        <AwaitingReview what="Keterangan sholat sunnah" />
      ) : (
        <SunnahList items={sunnah} lastThirdAt={lastThird(place, now)} />
      )}

      <LocationPicker open={pick} onClose={() => setPick(false)} />
    </Screen>
  )
}

function PrayerArc({ times, now }: { times: Record<PrayerKey, Date>; now: Date }) {
  const start = times.subuh.getTime()
  const end = times.isya.getTime()
  const pos = (t: number) => Math.min(1, Math.max(0, (t - start) / (end - start)))
  const pt = (f: number) => ({ x: 16 + 290 * f, y: 100 - Math.sin(Math.PI * f) * 82 })
  const cur = pt(pos(now.getTime()))
  return (
    <svg viewBox="0 0 322 118" className="mt-3 w-full" role="img" aria-label="Lintasan waktu sholat hari ini">
      <path d="M16 100A145 82 0 0 1 306 100" fill="none" stroke="rgba(255,255,255,.18)" strokeWidth="2" strokeDasharray="3 6" />
      <path d="M0 104h322" stroke="rgba(255,255,255,.14)" />
      {WAJIB.map((k) => {
        const p = pt(pos(times[k].getTime()))
        const past = times[k] <= now
        return (
          <g key={k}>
            <circle cx={p.x} cy={p.y} r={5} fill={past ? '#E3CD9A' : '#24443B'} stroke="#E3CD9A" strokeWidth="2" />
            <text x={p.x} y={p.y + (p.y > 80 ? 18 : -10)} textAnchor="middle" fontSize="10" fontWeight="700" fill="#CFE0D8">
              {PRAYER_LABEL[k]}
            </text>
          </g>
        )
      })}
      <circle cx={cur.x} cy={cur.y} r="9" fill="#E3CD9A" opacity=".3" className="twinkle" />
      <circle cx={cur.x} cy={cur.y} r="5" fill="#E3CD9A" />
    </svg>
  )
}

function SunnahList({ items, lastThirdAt }: { items: ContentItem<{ key: string; rakaat: string; when: string }>[]; lastThirdAt: Date }) {
  const { done, toggle } = usePrayerLog()
  const RAWATIB = [
    ['rawatib-subuh', 'Qabliyah Subuh', '2'],
    ['rawatib-dzuhur-q', 'Qabliyah Dzuhur', '4'],
    ['rawatib-dzuhur-b', "Ba'diyah Dzuhur", '2'],
    ['rawatib-maghrib', "Ba'diyah Maghrib", '2'],
    ['rawatib-isya', "Ba'diyah Isya", '2'],
  ]
  const [open, setOpen] = useState<string | null>(null)
  const rawDone = RAWATIB.filter(([k]) => done.has(k)).length
  return (
    <div className="flex flex-col gap-3">
      {items.map((it) => {
        const key = it.data!.key
        const isRaw = key === 'rawatib'
        return (
          <div key={it.id} className="card p-4">
            <button className="flex w-full items-center gap-3 text-left" onClick={() => setOpen(open === it.id ? null : it.id)}>
              <div className="flex-1">
                <div className="flex items-center gap-2 text-[16px] font-bold">
                  {it.title} <ReviewBadge item={it} />
                </div>
                <div className="text-[13px] text-muted">{key === 'witir' ? `${it.body} Sepertiga malam terakhir mulai ${hhmm(lastThirdAt)}.` : it.body}</div>
              </div>
              {isRaw ? (
                <Ring pct={rawDone / RAWATIB.length} size={44} stroke={5}>
                  <span className="text-[11px] font-bold">{rawDone}/5</span>
                </Ring>
              ) : (
                <span
                  role="checkbox"
                  aria-checked={done.has(key)}
                  aria-label={`Tandai ${it.title}`}
                  onClick={async (e) => {
                    e.stopPropagation()
                    vibrate(6)
                    if (await toggle(key)) toast(`${it.title} tercatat`)
                  }}
                  className={`flex h-9 w-9 items-center justify-center rounded-full border-2 ${done.has(key) ? 'pop border-green bg-green text-white' : 'border-line'}`}
                >
                  {done.has(key) && <Icon name="check" size={18} strokeWidth={3} />}
                </span>
              )}
            </button>
            {isRaw && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {RAWATIB.map(([k, label, n]) => (
                  <button key={k} onClick={() => toggle(k)} className={`h-9 rounded-full border px-3 text-[13px] font-semibold ${done.has(k) ? 'pop border-green bg-mint text-emerald-dark' : 'border-line'}`}>
                    {label} · {n}
                  </button>
                ))}
              </div>
            )}
            {open === it.id && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="mt-3 flex flex-col gap-2 overflow-hidden">
                {it.translation && <div className="text-[14px] leading-relaxed">"{it.translation}"</div>}
                <SourceChips sources={it.sources} />
              </motion.div>
            )}
          </div>
        )
      })}
    </div>
  )
}

/* ---------------- Kiblat ---------------- */
type OrientationEventIOS = DeviceOrientationEvent & { webkitCompassHeading?: number }

export function Kiblat() {
  const place = useSettings((s) => s.place)
  const qibla = qiblaDirection(place)
  const [heading, setHeading] = useState<number | null>(null)
  const [needsPermission, setNeedsPermission] = useState(false)

  const start = () => {
    const handler = (e: Event) => {
      const ev = e as OrientationEventIOS
      if (typeof ev.webkitCompassHeading === 'number') setHeading(ev.webkitCompassHeading)
      else if (ev.absolute && ev.alpha != null) setHeading(360 - ev.alpha)
    }
    window.addEventListener('deviceorientationabsolute', handler)
    window.addEventListener('deviceorientation', handler)
    return () => {
      window.removeEventListener('deviceorientationabsolute', handler)
      window.removeEventListener('deviceorientation', handler)
    }
  }

  useEffect(() => {
    const DOE = window.DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> }
    if (DOE && typeof DOE.requestPermission === 'function') {
      setNeedsPermission(true)
      return
    }
    return start()
  }, [])

  const rotation = heading == null ? 0 : -heading
  const diff = heading == null ? null : ((qibla - heading + 540) % 360) - 180
  const aligned = diff != null && Math.abs(diff) < 4
  useEffect(() => {
    if (aligned) vibrate(20)
  }, [aligned])

  return (
    <Screen title="Arah kiblat" subtitle={`${place.name} · ${Math.round(qibla)}° dari utara`} back>
      <div className="card relative flex flex-col items-center overflow-hidden bg-[#1F2833] px-5 py-8 text-white">
        <svg className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
          {Array.from({ length: 24 }).map((_, i) => (
            <circle key={i} cx={`${(i * 37) % 100}%`} cy={`${(i * 53) % 100}%`} r={i % 3 ? 1 : 1.6} fill="#fff" opacity=".5" className="twinkle" style={{ animationDelay: `${i * 0.2}s` }} />
          ))}
        </svg>
        <motion.div className="relative h-[280px] w-[280px]" animate={{ rotate: rotation }} transition={{ type: 'spring', stiffness: 60, damping: 15 }}>
          <svg viewBox="0 0 280 280" className="absolute inset-0" aria-hidden="true">
            <circle cx="140" cy="140" r="132" fill="none" stroke="rgba(255,255,255,.18)" strokeWidth="2" />
            {Array.from({ length: 72 }).map((_, i) => (
              <line key={i} x1="140" y1="10" x2="140" y2={i % 6 ? 18 : 26} stroke="rgba(255,255,255,.35)" strokeWidth={i % 6 ? 1 : 2} transform={`rotate(${i * 5} 140 140)`} />
            ))}
            {['U', 'T', 'S', 'B'].map((l, i) => (
              <text key={l} x="140" y="46" textAnchor="middle" fill={i === 0 ? '#E3CD9A' : '#CFE0D8'} fontSize="16" fontWeight="800" transform={`rotate(${i * 90} 140 140)`}>
                {l}
              </text>
            ))}
            <g transform={`rotate(${qibla} 140 140)`}>
              <line x1="140" y1="140" x2="140" y2="58" stroke={aligned ? '#7FD1A8' : '#E3CD9A'} strokeWidth="4" strokeLinecap="round" />
            </g>
          </svg>
          <div className="absolute" style={{ left: 140 + Math.sin((qibla * Math.PI) / 180) * 104 - 17, top: 140 - Math.cos((qibla * Math.PI) / 180) * 104 - 17, transform: `rotate(${-rotation}deg)` }}>
            <KaabaMark />
          </div>
        </motion.div>
        <div className="mt-6 text-center">
          {needsPermission && heading == null ? (
            <button
              onClick={async () => {
                const DOE = window.DeviceOrientationEvent as unknown as { requestPermission: () => Promise<string> }
                const r = await DOE.requestPermission()
                if (r === 'granted') {
                  setNeedsPermission(false)
                  start()
                } else toast('Izin kompas ditolak')
              }}
              className="h-12 rounded-2xl bg-white px-5 text-[15px] font-bold text-[#1F2833]"
            >
              Aktifkan kompas
            </button>
          ) : heading == null ? (
            <div className="text-[14px] text-[#CFE0D8]">Kompas tidak tersedia di perangkat ini. Hadapkan bagian atas HP ke {Math.round(qibla)}° dari arah utara.</div>
          ) : aligned ? (
            <div className="pop text-[18px] font-bold text-[#7FD1A8]">Sudah menghadap kiblat</div>
          ) : (
            <div className="text-[16px] font-semibold">Putar {diff! > 0 ? 'ke kanan' : 'ke kiri'} {Math.abs(Math.round(diff!))}°</div>
          )}
        </div>
      </div>
      <div className="px-1 text-[13px] text-muted">Letakkan HP mendatar dan jauhkan dari benda logam atau magnet. Akurasi kompas HP bisa meleset beberapa derajat.</div>
    </Screen>
  )
}

/* ---------------- Dzikir counter ---------------- */
function Counter({ item, count, target, onTap, size = 220 }: { item: ContentItem<DzikirData>; count: number; target: number; onTap: () => void; size?: number }) {
  return (
    <div className="flex flex-col items-center gap-4">
      <button onClick={onTap} aria-label={`Hitung ${item.title}, ${count} dari ${target}`} className="rounded-full">
        <Ring pct={count / target} size={size} stroke={14} color="#E3CD9A" track="rgba(255,255,255,.15)">
          <motion.div key={count} initial={{ scale: 0.85 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 600, damping: 15 }} className="text-[56px] font-extrabold text-white tabular-nums">
            {count}
          </motion.div>
          <div className="text-[13px] font-semibold text-[#CFE0D8]">dari {target}</div>
        </Ring>
      </button>
    </div>
  )
}

export function DzikirBada() {
  const items = useContent<DzikirData>('dzikir', 'bada-sholat')
  const [idx, setIdx] = useState(0)
  const [count, setCount] = useState(0)
  const [finished, setFinished] = useState(false)
  const day = useToday()
  if (items === undefined) return null
  if (!items.length)
    return (
      <Screen title="Dzikir ba'da sholat" back>
        <AwaitingReview what="Bacaan dzikir" />
      </Screen>
    )
  const it = items[idx]
  const target = it.data!.count
  const tap = async () => {
    if (finished) return
    vibrate(count + 1 >= target ? 25 : 6)
    if (count + 1 >= target) {
      if (idx + 1 < items.length) {
        setIdx(idx + 1)
        setCount(0)
      } else {
        setCount(target)
        setFinished(true)
        await bumpActivity((d) => ({ dzikir_bada: d.dzikir_bada + 1 }))
        toast('MasyaAllah, dzikir selesai')
      }
    } else setCount(count + 1)
  }
  return (
    <Screen title="Dzikir ba'da sholat" subtitle={`Selesai hari ini: ${day.dzikir_bada}×`} back>
      <div className="card flex flex-col items-center gap-5 bg-emerald-dark px-5 py-7 text-white" onClick={tap}>
        <div className="flex gap-1.5">
          {items.map((x, i) => (
            <span key={x.id} className={`h-1.5 w-8 rounded-full ${i < idx || finished ? 'bg-sand' : i === idx ? 'bg-white' : 'bg-white/20'}`} />
          ))}
        </div>
        <div className="text-[12px] font-bold tracking-[0.1em] text-sand uppercase">{it.title}</div>
        <div className="ar text-center text-[32px] leading-[1.8]">{it.arabic}</div>
        <div className="text-center text-[14px] text-[#CFE0D8]">{it.latin}</div>
        <Counter item={it} count={finished ? target : count} target={target} onTap={() => {}} />
        <div className="text-[13px] text-[#CFE0D8]">{finished ? 'Selesai. Semoga Allah menerima.' : 'Ketuk di mana saja pada kartu ini'}</div>
      </div>
      <div className="card flex flex-col gap-2 p-4">
        <div className="flex items-center justify-between">
          <div className="text-[14px] leading-relaxed">{it.translation}</div>
        </div>
        <div className="flex items-center gap-2">
          <ReviewBadge item={it} />
        </div>
        <SourceChips sources={it.sources} />
      </div>
      <button
        onClick={() => {
          setIdx(0)
          setCount(0)
          setFinished(false)
        }}
        className="mx-auto flex h-11 items-center gap-2 rounded-full px-4 text-[14px] font-bold text-muted"
      >
        <Icon name="refresh" size={18} /> Ulangi dari awal
      </button>
    </Screen>
  )
}

/* ---------------- Dzikir pagi petang ---------------- */
export function PagiPetang() {
  const items = useContent<DzikirData>('dzikir', 'pagi-petang')
  const [mode, setMode] = useState<'pagi' | 'petang'>(new Date().getHours() < 12 ? 'pagi' : 'petang')
  const [idx, setIdx] = useState(0)
  const [count, setCount] = useState(0)
  const [doneSet, setDoneSet] = useState<Set<number>>(new Set())
  const list = useMemo(
    () =>
      (items ?? [])
        .filter((i) => i.data!.when === 'both' || i.data!.when === mode)
        .map((i) => (mode === 'petang' && i.data!.petang ? { ...i, ...i.data!.petang } : i)),
    [items, mode],
  )
  useEffect(() => {
    setIdx(0)
    setCount(0)
    setDoneSet(new Set())
  }, [mode])

  if (items === undefined) return null
  if (!list.length)
    return (
      <Screen title="Dzikir pagi petang" back>
        <AwaitingReview what="Dzikir pagi petang" />
      </Screen>
    )
  const it = list[idx]
  const target = it.data!.count
  const isDone = doneSet.has(idx)
  const tap = async () => {
    if (isDone) return
    vibrate(6)
    if (count + 1 >= target) {
      const nd = new Set(doneSet).add(idx)
      setDoneSet(nd)
      setCount(0)
      if (nd.size === list.length) {
        await bumpActivity(() => (mode === 'pagi' ? { dzikir_pagi: true } : { dzikir_petang: true }))
        toast(`MasyaAllah, dzikir ${mode} selesai`)
      } else {
        const nx = list.findIndex((_, k) => k > idx && !nd.has(k))
        if (nx !== -1) setIdx(nx)
        toast(`${it.title} selesai`)
      }
    } else setCount(count + 1)
  }

  return (
    <Screen title="Dzikir pagi petang" subtitle={`${doneSet.size} dari ${list.length} selesai · ${mode === 'pagi' ? 'setelah Subuh' : 'setelah Ashar'}`} back>
      <Segmented
        value={mode}
        onChange={setMode}
        options={[
          { value: 'pagi', label: 'Pagi' },
          { value: 'petang', label: 'Petang' },
        ]}
      />
      <div className="flex gap-1.5">
        {list.map((_, k) => (
          <button key={k} aria-label={`Bacaan ${k + 1}`} onClick={() => (setIdx(k), setCount(0))} className={`h-2 flex-1 rounded-full ${doneSet.has(k) ? 'bg-green' : k === idx ? 'bg-[#9DBFAF]' : 'bg-line'}`} />
        ))}
      </div>
      <motion.div key={`${mode}-${idx}`} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} className="card flex flex-col gap-3 p-5">
        <div className="flex items-center justify-between">
          <div className="text-[12px] font-bold tracking-[0.06em] text-green uppercase">
            {idx + 1}/{list.length} · {it.title}
          </div>
          <span className="rounded-full bg-cream px-2.5 py-1 text-[12px] font-bold text-gold-dark">{target}×</span>
        </div>
        <div className="ar text-right text-ink" style={{ fontSize: (it.arabic?.length ?? 0) > 120 ? 22 : (it.arabic?.length ?? 0) > 60 ? 26 : 32 }}>
          {it.arabic}
        </div>
        <LatinLine text={it.latin} />
        <div className="text-[14px] leading-relaxed text-muted">{it.translation}</div>
        <div className="flex items-center gap-2">
          <ReviewBadge item={it} />
        </div>
        <SourceChips sources={it.sources} />
      </motion.div>
      <button onClick={tap} className="card flex items-center justify-center gap-4 bg-emerald-dark p-5 text-white" aria-label="Ketuk setiap selesai membaca">
        <Ring pct={isDone ? 1 : count / target} size={84} stroke={8} color="#E3CD9A" track="rgba(255,255,255,.15)">
          <span className="text-[22px] font-extrabold tabular-nums">{isDone ? target : count}</span>
        </Ring>
        <div className="text-left text-[14px] text-[#CFE0D8]">
          {isDone ? 'Selesai. Pilih bacaan lain di atas.' : target === 1 ? 'Baca sekali, lalu ketuk.' : `Ketuk setiap selesai membaca. ${target - count} lagi.`}
        </div>
      </button>
      <div className="px-1 text-[12px] text-faint">Teks lengkap mengikuti buku Dzikir Pagi Petang karya Ustadz Yazid bin Abdul Qadir Jawas, setelah diperiksa ustadz.</div>
    </Screen>
  )
}

function LatinLine({ text }: { text?: string }) {
  const latinOn = useSettings((s) => s.latinOn)
  if (!latinOn || !text) return null
  return <div className="text-[14px] text-green italic">{text}</div>
}

export function Sholat() {
  return <Jadwal />
}

export function SholatSettingsHint() {
  const { notify, set } = useSettings()
  return (
    <div className="card divide-y divide-line">
      {WAJIB.map((k) => (
        <div key={k} className="flex items-center justify-between px-4 py-3">
          <span className="text-[15px] font-semibold">Pengingat {PRAYER_LABEL[k]}</span>
          <Toggle on={notify[k]} onChange={(v) => set({ notify: { ...notify, [k]: v } })} label={`Pengingat ${PRAYER_LABEL[k]}`} />
        </div>
      ))}
    </div>
  )
}
