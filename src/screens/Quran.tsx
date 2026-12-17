import { useLiveQuery } from 'dexie-react-hooks'
import { motion } from 'motion/react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router'
import { Icon } from '../components/Icon'
import { AwaitingReview, ReviewBadge, Ring, Screen, Segmented, Sheet, SourceChips, Toggle, toast, vibrate } from '../components/ui'
import type { TajwidData } from '../content/types'
import { useContent, useContentItem } from '../lib/content'
import { db, today } from '../lib/db'
import { bumpActivity, useToday } from '../lib/hooks'
import { ayahAudio, BASMALAH, fetchSurah, type Ayah, type SurahText } from '../lib/quran'
import { playAudio, stopAudio } from '../lib/recorder'
import { SURAH, TOTAL_AYAT, surahName } from '../lib/surahs'
import { parseTajweed } from '../lib/tajweed'
import { useSettings } from '../state/settings'

const PILIHAN: [number, number, number, string][] = [
  [2, 255, 255, 'Ayat Kursi'],
  [2, 285, 286, 'Penutup Al-Baqarah'],
  [18, 1, 10, 'Awal Al-Kahfi'],
  [67, 1, 30, 'Al-Mulk'],
  [36, 1, 83, 'Ya Sin'],
]

export function QuranList() {
  const [q, setQ] = useState('')
  const [seg, setSeg] = useState<'surat' | 'juz30' | 'pilihan'>('surat')
  const last = useSettings((s) => s.quranLast)
  const readCount = useLiveQuery(() => db.read_ayah.count(), []) ?? 0
  const day = useToday()
  const nav = useNavigate()
  const rows = useMemo(() => {
    const all = SURAH.map((s, i) => ({ n: i + 1, name: s[0], arti: s[1], ayat: s[2], makki: s[3] }))
    const base = seg === 'juz30' ? all.filter((s) => s.n >= 78) : all
    const qq = q.toLowerCase().replace(/[^a-z0-9]/g, '')
    return qq ? base.filter((s) => s.name.toLowerCase().replace(/[^a-z0-9]/g, '').includes(qq) || String(s.n) === qq || s.arti.toLowerCase().includes(q.toLowerCase())) : base
  }, [q, seg])

  return (
    <Screen title="Quran" subtitle="Riwayat Hafsh 'an 'Ashim · terjemahan Kemenag">
      <div className="card flex items-center gap-4 p-5">
        <Ring pct={readCount / TOTAL_AYAT} size={84} stroke={9} color="#B8975A">
          <span className="text-[15px] font-extrabold">{((readCount / TOTAL_AYAT) * 100).toFixed(1)}%</span>
        </Ring>
        <div className="flex-1">
          <div className="text-[17px] font-bold">Progres khatam</div>
          <div className="text-[13px] text-muted">
            {readCount.toLocaleString('id-ID')} dari 6.236 ayat · hari ini {day.ayat} ayat
          </div>
          {last && (
            <button onClick={() => nav(`/quran/${last.surah}#a${last.ayah}`)} className="mt-2 inline-flex h-10 items-center gap-2 rounded-full bg-emerald px-4 text-[14px] font-bold text-white">
              <Icon name="bookmark" size={15} /> Lanjut {surahName(last.surah)} : {last.ayah}
            </button>
          )}
        </div>
      </div>

      <label className="card flex h-12 items-center gap-2 px-4">
        <Icon name="search" size={18} className="text-muted" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari surat, nomor, atau arti" className="flex-1 bg-transparent text-[15px] outline-none" aria-label="Cari surat" />
      </label>

      <Segmented
        value={seg}
        onChange={setSeg}
        options={[
          { value: 'surat', label: 'Surat' },
          { value: 'juz30', label: 'Juz 30' },
          { value: 'pilihan', label: 'Pilihan' },
        ]}
      />

      {seg === 'pilihan' ? (
        <div className="card divide-y divide-line">
          {PILIHAN.map(([s, a, b, title]) => (
            <Link key={title} to={`/quran/${s}#a${a}`} className="flex items-center gap-3 px-4 py-3.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-cream text-gold-dark">
                <Icon name="bookmark" size={18} />
              </span>
              <div className="flex-1">
                <div className="text-[16px] font-bold">{title}</div>
                <div className="text-[12px] text-muted">
                  {surahName(s)} {a === b ? a : `${a}–${b}`}
                </div>
              </div>
              <Icon name="chevron" className="text-faint" />
            </Link>
          ))}
          <Link to="/quran/tajwid" className="flex items-center gap-3 px-4 py-3.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-mint text-emerald">
              <Icon name="list" size={18} />
            </span>
            <div className="flex-1 text-[16px] font-bold">Daftar hukum tajwid</div>
            <Icon name="chevron" className="text-faint" />
          </Link>
        </div>
      ) : (
        <div className="card divide-y divide-line">
          {rows.map((s) => (
            <Link key={s.n} to={`/quran/${s.n}`} className="flex items-center gap-3 px-4 py-3">
              <span className="relative flex h-10 w-10 shrink-0 items-center justify-center text-[13px] font-bold text-emerald">
                <svg viewBox="0 0 40 40" className="absolute inset-0" aria-hidden="true">
                  <path d="M20 2l5 6.5 8 .7-.7 8L38 20l-5.7 3.8.7 8-8 .7L20 38l-5-5.5-8-.7.7-8L2 20l5.7-3.8-.7-8 8-.7z" fill="none" stroke="currentColor" strokeOpacity=".35" strokeWidth="1.5" />
                </svg>
                {s.n}
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-[16px] font-bold">{s.name}</div>
                <div className="text-[12px] text-muted">
                  {s.arti} · {s.ayat} ayat · {s.makki ? 'Makkiyah' : 'Madaniyah'}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </Screen>
  )
}

export function QuranLanjut() {
  const last = useSettings((s) => s.quranLast)
  return <Navigate to={last ? `/quran/${last.surah}#a${last.ayah}` : '/quran/1'} replace />
}

export function SurahReader() {
  const n = Number(useParams().n)
  const [data, setData] = useState<SurahText | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const s = useSettings()
  const [playing, setPlaying] = useState<number | null>(null)
  const [continuous, setContinuous] = useState(false)
  const [ruleCode, setRuleCode] = useState<{ code: string; text: string } | null>(null)
  const [tafsirFor, setTafsirFor] = useState<Ayah | null>(null)
  const [showSettings, setShowSettings] = useState(false)
  const readSet = useLiveQuery(async () => {
    if (!data) return new Set<number>()
    const first = data.ayahs[0].number
    const last = data.ayahs[data.ayahs.length - 1].number
    return new Set(await db.read_ayah.where('number').between(first, last, true, true).primaryKeys())
  }, [data])
  const playingRef = useRef<number | null>(null)

  useEffect(() => {
    setData(null)
    setErr(null)
    fetchSurah(n)
      .then(setData)
      .catch((e) => setErr(e.message))
    return () => stopAudio()
  }, [n])

  useEffect(() => {
    if (!data) return
    const id = location.hash.slice(1)
    if (id) setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 150)
  }, [data])

  const markRead = async (a: Ayah) => {
    if (await db.read_ayah.get(a.number)) return
    await db.read_ayah.put({ number: a.number, date: today() })
    await bumpActivity((d) => ({ ayat: d.ayat + 1 }))
    s.set({ quranLast: { surah: n, ayah: a.numberInSurah } })
  }

  const play = (idx: number, cont: boolean) => {
    if (!data) return
    const a = data.ayahs[idx]
    if (!a) {
      setPlaying(null)
      playingRef.current = null
      toast(`${surahName(n)} selesai. Alhamdulillah`)
      return
    }
    setPlaying(idx)
    playingRef.current = idx
    document.getElementById(`a${a.numberInSurah}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    playAudio(ayahAudio(a.number), () => {
      markRead(a)
      if (cont && playingRef.current === idx) play(idx + 1, true)
      else if (playingRef.current === idx) setPlaying(null)
    })
  }
  const stop = () => {
    stopAudio()
    playingRef.current = null
    setPlaying(null)
    setContinuous(false)
  }

  const meta = SURAH[n - 1]
  return (
    <Screen
      title={meta?.[0] ?? `Surat ${n}`}
      subtitle={meta ? `${meta[1]} · ${meta[2]} ayat` : undefined}
      back="/quran"
      right={
        <button onClick={() => setShowSettings(true)} aria-label="Pengaturan bacaan" className="glass flex h-10 w-10 items-center justify-center rounded-full">
          <Icon name="gear" size={20} />
        </button>
      }
    >
      <div className={s.mushafStyle === 'madinah' ? 'mushaf-madinah contents' : 'contents'}>
        {err && <div className="card p-5 text-[14px] text-muted">Butuh internet untuk membuka surat ini pertama kali. Setelah itu bisa dibaca offline. ({err})</div>}
        {!data && !err && Array.from({ length: 4 }).map((_, i) => <div key={i} className="card h-32 animate-pulse" />)}
        {data && (
          <>
            <div className="flex gap-2">
              <button
                onClick={() => (continuous ? stop() : (setContinuous(true), play(playing ?? 0, true)))}
                className="flex h-11 flex-1 items-center justify-center gap-2 rounded-2xl bg-emerald text-[15px] font-bold text-white"
              >
                <Icon name={continuous ? 'stop' : 'play'} size={16} fillOpacity={1} /> {continuous ? 'Berhenti' : 'Putar terus'}
              </button>
              <button
                onClick={async () => {
                  for (const a of data.ayahs) await markRead(a)
                  toast('Surat ditandai sudah dibaca')
                }}
                className="flex h-11 items-center justify-center gap-2 rounded-2xl bg-surface px-4 text-[14px] font-bold shadow-sm"
              >
                <Icon name="check" size={16} /> Tandai semua
              </button>
            </div>
            {n !== 1 && n !== 9 && <div className="ar py-2 text-center text-[26px] text-emerald">{BASMALAH}</div>}
            {data.ayahs.map((a, idx) => (
              <AyahCard
                key={a.number}
                a={a}
                read={!!readSet?.has(a.number)}
                playing={playing === idx}
                onPlay={() => (playing === idx ? stop() : play(idx, false))}
                onRead={async () => {
                  vibrate(6)
                  await markRead(a)
                }}
                onTafsir={() => setTafsirFor(a)}
                onRule={(code, text) => setRuleCode({ code, text })}
              />
            ))}
            {n < 114 && (
              <Link to={`/quran/${n + 1}`} className="card flex items-center justify-between p-4 text-[15px] font-bold">
                Surat berikutnya: {surahName(n + 1)} <Icon name="chevron" />
              </Link>
            )}
          </>
        )}
      </div>

      {playing !== null && data && (
        <div className="glass pop fixed inset-x-4 bottom-[calc(98px+env(safe-area-inset-bottom))] z-40 mx-auto flex h-14 max-w-[520px] items-center gap-3 rounded-[20px] pr-2 pl-4">
          <div className="flex h-5 items-center gap-[3px]">
            {[0, 0.2, 0.4].map((d) => (
              <span key={d} className="wave-bar h-4" style={{ animationDelay: `${d}s`, width: 3 }} />
            ))}
          </div>
          <div className="flex-1 text-[14px] font-bold">
            {surahName(n)} · ayat {data.ayahs[playing].numberInSurah}
          </div>
          <button onClick={stop} aria-label="Berhenti" className="flex h-11 w-11 items-center justify-center rounded-full bg-[#101814] text-white">
            <Icon name="stop" size={14} fillOpacity={1} />
          </button>
        </div>
      )}

      <TajwidSheet rule={ruleCode} onClose={() => setRuleCode(null)} />
      <TafsirSheet ayah={tafsirFor} surah={n} onClose={() => setTafsirFor(null)} />
      <ReadingSettings open={showSettings} onClose={() => setShowSettings(false)} />
    </Screen>
  )
}

function AyahCard({ a, read, playing, onPlay, onRead, onTafsir, onRule }: { a: Ayah; read: boolean; playing: boolean; onPlay: () => void; onRead: () => void; onTafsir: () => void; onRule: (code: string, text: string) => void }) {
  const { latinOn, translationOn, tajwidOn, arabicSize } = useSettings()
  const segs = useMemo(() => parseTajweed(a.tajweed), [a.tajweed])
  return (
    <motion.div id={`a${a.numberInSurah}`} layout className={`card flex flex-col gap-3 p-4 transition-shadow ${playing ? 'ring-2 ring-emerald' : ''}`}>
      <div className="flex items-center gap-1">
        <span className="flex h-8 min-w-8 items-center justify-center rounded-full bg-mint px-2 text-[12px] font-bold text-emerald">{a.numberInSurah}</span>
        <span className="ml-1 text-[11px] font-semibold text-faint">
          Juz {a.juz} · hal. {a.page}
        </span>
        <div className="flex-1" />
        <button onClick={onPlay} aria-label={playing ? 'Berhenti' : `Putar ayat ${a.numberInSurah}`} className="flex h-9 w-9 items-center justify-center rounded-full text-emerald">
          <Icon name={playing ? 'pause' : 'play'} size={18} />
        </button>
        <button onClick={onTafsir} aria-label="Tafsir ayat" className="flex h-9 w-9 items-center justify-center rounded-full text-muted">
          <Icon name="book" size={18} />
        </button>
        <button onClick={onRead} aria-label={read ? 'Sudah dibaca' : 'Tandai sudah dibaca'} aria-pressed={read} className={`flex h-9 w-9 items-center justify-center rounded-full ${read ? 'text-green' : 'text-faint'}`}>
          <Icon name="check" size={18} strokeWidth={read ? 3 : 2} />
        </button>
      </div>
      <div className="ar text-right text-ink" style={{ fontSize: arabicSize }}>
        {tajwidOn
          ? segs.map((sg, i) =>
              sg.code ? (
                <span key={i} role="button" tabIndex={0} className={`tj-${sg.code} cursor-pointer`} onClick={() => onRule(sg.code!, sg.text)} onKeyDown={(e) => e.key === 'Enter' && onRule(sg.code!, sg.text)}>
                  {sg.text}
                </span>
              ) : (
                <span key={i}>{sg.text}</span>
              ),
            )
          : a.arabic}
        <span className="mx-1 text-[0.7em] text-gold">﴿{a.numberInSurah.toLocaleString('ar-EG')}﴾</span>
      </div>
      {latinOn && a.latin && <div className="text-[14px] text-green italic">{a.latin}</div>}
      {translationOn && <div className="text-[15px] leading-relaxed text-ink/85">{a.translation}</div>}
    </motion.div>
  )
}

function TajwidSheet({ rule, onClose }: { rule: { code: string; text: string } | null; onClose: () => void }) {
  const rules = useContent<TajwidData>('tajwid')
  const r = rules?.find((x) => rule && x.data!.codes.includes(rule.code))
  return (
    <Sheet open={!!rule} onClose={onClose} label="Hukum tajwid">
      {r ? (
        <div className="flex flex-col gap-2.5">
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full" style={{ background: r.data!.color }} />
            <span className="text-[12px] font-bold tracking-[0.06em] text-muted">HUKUM TAJWID</span>
            <ReviewBadge item={r} />
          </div>
          <div className="flex items-center justify-between">
            <div className="text-[24px] font-extrabold tracking-[-0.02em]">{r.title}</div>
            <div className={`ar text-[36px] tj-${rule?.code}`}>{rule?.text}</div>
          </div>
          <div className="text-[15px] leading-relaxed">{r.body}</div>
          <div className="rounded-2xl bg-soft px-3.5 py-3 text-[14px] leading-relaxed">
            <b>Cara baca:</b> {r.data!.how}
          </div>
          <SourceChips sources={r.sources} />
        </div>
      ) : (
        <AwaitingReview what="Penjelasan hukum tajwid ini" />
      )}
    </Sheet>
  )
}

function TafsirSheet({ ayah, surah, onClose }: { ayah: Ayah | null; surah: number; onClose: () => void }) {
  const item = useContentItem(ayah ? `tafsir.${surah}.${ayah.numberInSurah}` : undefined)
  return (
    <Sheet open={!!ayah} onClose={onClose} label="Tafsir">
      {ayah && (
        <div className="flex flex-col gap-3">
          <div className="text-[12px] font-bold tracking-[0.06em] text-muted uppercase">
            Tafsir · {surahName(surah)} : {ayah.numberInSurah}
          </div>
          <div className="ar text-right text-[24px]">{ayah.arabic}</div>
          {item ? (
            <>
              <div className="text-[15px] leading-relaxed whitespace-pre-line">{item.body}</div>
              <ReviewBadge item={item} />
              <SourceChips sources={item.sources} />
            </>
          ) : item === null ? (
            <AwaitingReview what="Tafsir ayat ini" />
          ) : null}
        </div>
      )}
    </Sheet>
  )
}

function ReadingSettings({ open, onClose }: { open: boolean; onClose: () => void }) {
  const s = useSettings()
  return (
    <Sheet open={open} onClose={onClose} label="Pengaturan bacaan">
      <div className="flex flex-col gap-1">
        <div className="mb-2 text-[22px] font-extrabold">Tampilan bacaan</div>
        {(
          [
            ['tajwidOn', 'Warna tajwid'],
            ['translationOn', 'Terjemahan'],
            ['latinOn', 'Latin (transliterasi)'],
          ] as const
        ).map(([k, label]) => (
          <div key={k} className="flex h-14 items-center justify-between">
            <span className="text-[16px] font-semibold">{label}</span>
            <Toggle on={s[k]} onChange={(v) => s.set({ [k]: v })} label={label} />
          </div>
        ))}
        <div className="py-2">
          <div className="mb-2 flex justify-between text-[16px] font-semibold">
            Ukuran huruf Arab <span className="text-muted">{s.arabicSize}px</span>
          </div>
          <input type="range" min={22} max={48} value={s.arabicSize} onChange={(e) => s.set({ arabicSize: Number(e.target.value) })} className="w-full accent-[#0E5E4A]" aria-label="Ukuran huruf Arab" />
          <div className="ar mt-2 text-center" style={{ fontSize: s.arabicSize }}>
            بِسْمِ ٱللَّهِ
          </div>
        </div>
        <div className="py-2">
          <div className="mb-2 text-[16px] font-semibold">Gaya mushaf</div>
          <Segmented
            value={s.mushafStyle}
            onChange={(v) => s.set({ mushafStyle: v })}
            options={[
              { value: 'indonesia', label: 'Indonesia' },
              { value: 'madinah', label: 'Madinah' },
            ]}
          />
        </div>
      </div>
    </Sheet>
  )
}

export function TajwidList() {
  const rules = useContent<TajwidData>('tajwid')
  return (
    <Screen title="Hukum tajwid" subtitle="Ketuk huruf berwarna saat membaca untuk penjelasan" back>
      {rules?.length === 0 && <AwaitingReview what="Penjelasan tajwid" />}
      {rules?.map((r) => (
        <div key={r.id} className="card flex flex-col gap-2 p-4">
          <div className="flex items-center gap-2">
            <span className="h-3.5 w-3.5 rounded-full" style={{ background: r.data!.color }} />
            <span className="text-[17px] font-bold">{r.title}</span>
            <div className="flex-1" />
            <ReviewBadge item={r} />
          </div>
          <div className="text-[14px] leading-relaxed text-muted">{r.body}</div>
          <div className="text-[14px]">
            <b>Cara baca:</b> {r.data!.how}
          </div>
          <SourceChips sources={r.sources} />
        </div>
      ))}
    </Screen>
  )
}
