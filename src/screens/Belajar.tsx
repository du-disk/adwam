import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router'
import { Icon } from '../components/Icon'
import { AwaitingReview, ReviewBadge, Ring, Screen, SourceChips, toast, vibrate } from '../components/ui'
import { TAHAP } from '../content/seed/curriculum'
import { useContent } from '../lib/content'
import { useStreak, useToday } from '../lib/hooks'
import { buildQuiz, completeLesson, nextLesson, tahapUnlocked, useLessons, type Lesson } from '../lib/learn'
import { fetchSurah, ayahAudio, type Ayah } from '../lib/quran'
import { playAudio, stopAudio, useRecorder } from '../lib/recorder'
import { useSettings } from '../state/settings'

export function BelajarMap() {
  const { lessons, done } = useLessons()
  const startTahap = useSettings((s) => s.startTahap)
  const { dailyMinutes } = useSettings()
  const day = useToday()
  const { streak } = useStreak()
  const motivasi = useContent('hadith', 'motivasi')?.find((h) => h.id === 'hadith.terbata-bata')
  const next = nextLesson(lessons, done, startTahap)
  const [openT, setOpenT] = useState<number | null>(next?.data?.tahap ?? startTahap)

  if (lessons === undefined) return null
  return (
    <Screen title="Belajar" subtitle="Baca Quran dari nol, 5 sampai 10 menit sehari">
      <div className="card flex items-center gap-4 p-5">
        <Ring pct={day.learn_minutes / dailyMinutes} size={84} stroke={9}>
          <span className="text-[18px] font-extrabold tabular-nums">{day.learn_minutes}</span>
          <span className="text-[10px] text-muted">/{dailyMinutes} mnt</span>
        </Ring>
        <div className="flex-1">
          <div className="text-[17px] font-bold">{day.learn_minutes >= dailyMinutes ? 'Target hari ini tercapai' : 'Target hari ini'}</div>
          <div className="text-[13px] text-muted">
            Istiqamah {streak.current} hari · {done.size} pelajaran selesai
          </div>
          {next && (
            <Link to={`/belajar/${next.id}`} className="mt-2 inline-flex h-10 items-center gap-2 rounded-full bg-emerald px-4 text-[14px] font-bold text-white">
              <Icon name="play" size={14} fillOpacity={1} /> <span className="max-w-[170px] truncate">Lanjut: {next.title}</span>
            </Link>
          )}
        </div>
      </div>

      {lessons.length === 0 && <AwaitingReview what="Materi belajar" />}

      <div className="relative flex flex-col gap-3">
        <div className="absolute top-6 bottom-6 left-[31px] w-[3px] rounded-full bg-line" aria-hidden="true" />
        {TAHAP.map((t) => {
          const ls = lessons.filter((l) => l.data!.tahap === t.no)
          const n = ls.filter((l) => done.has(l.id)).length
          const unlocked = tahapUnlocked(t.no, lessons, done, startTahap)
          const complete = ls.length > 0 && n === ls.length
          const isOpen = openT === t.no
          return (
            <div key={t.no} className="relative">
              <button
                onClick={() => (unlocked ? setOpenT(isOpen ? null : t.no) : toast(`Selesaikan Tahap ${t.no - 1} dulu`))}
                className={`card flex w-full items-center gap-4 p-4 text-left ${unlocked ? '' : 'opacity-60'}`}
                aria-expanded={isOpen}
              >
                <span className={`relative z-10 flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-full text-[18px] font-extrabold ${complete ? 'bg-green text-white' : unlocked ? 'bg-mint text-emerald' : 'bg-line text-faint'}`}>
                  {complete ? <Icon name="check" strokeWidth={3} /> : unlocked ? t.no : <LockIcon />}
                </span>
                <div className="flex-1">
                  <div className="text-[12px] font-bold tracking-[0.06em] text-muted uppercase">Tahap {t.no}</div>
                  <div className="text-[17px] font-bold">{t.title}</div>
                  <div className="text-[13px] text-muted">{t.sub}</div>
                </div>
                <div className="text-right text-[13px] font-semibold text-muted tabular-nums">
                  {n}/{ls.length}
                </div>
              </button>
              <AnimatePresence initial={false}>
                {isOpen && unlocked && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                    <div className="flex flex-col gap-2 pt-2 pl-[62px]">
                      {ls.map((l) => (
                        <LessonRow key={l.id} l={l} done={done.has(l.id)} current={next?.id === l.id} />
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )
        })}
      </div>

      {motivasi && (
        <div className="card flex flex-col gap-2 bg-mint p-5">
          <div className="text-[15px] leading-relaxed font-semibold text-emerald-dark">{motivasi.translation}</div>
          <SourceChips sources={motivasi.sources} />
        </div>
      )}
    </Screen>
  )
}

function LockIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-label="Terkunci">
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </svg>
  )
}

function LessonRow({ l, done, current }: { l: Lesson; done: boolean; current: boolean }) {
  const d = l.data!
  return (
    <Link to={`/belajar/${l.id}`} className={`flex items-center gap-3 rounded-2xl border p-3 ${current ? 'border-emerald bg-mint' : 'border-line bg-surface'}`}>
      <span className="ar w-12 text-center text-[22px] leading-none text-emerald">{d.units[0]?.ar ?? '۝'}</span>
      <div className="flex-1">
        <div className="text-[15px] font-bold">
          {d.no}. {l.title}
        </div>
        <div className="text-[12px] text-muted">
          {d.minutes} menit · {done ? 'selesai' : current ? 'berikutnya' : 'belum'}
        </div>
      </div>
      {done ? <Icon name="check" className="text-green" strokeWidth={3} /> : <Icon name="chevron" className="text-faint" />}
    </Link>
  )
}

export function LanjutBelajar() {
  const { lessons, done } = useLessons()
  const startTahap = useSettings((s) => s.startTahap)
  if (lessons === undefined) return null
  const n = nextLesson(lessons, done, startTahap)
  return <Navigate to={n ? `/belajar/${n.id}` : '/belajar'} replace />
}

/* ---------------- lesson player ---------------- */
type Step = 'learn' | 'quiz' | 'result'

export function LessonScreen() {
  const { id } = useParams()
  const { lessons } = useLessons()
  const lesson = lessons?.find((l) => l.id === id)
  const [step, setStep] = useState<Step>('learn')
  const [score, setScore] = useState(100)
  const startedAt = useRef(Date.now())
  useEffect(() => {
    setStep('learn')
    startedAt.current = Date.now()
    return () => stopAudio()
  }, [id])

  if (lessons === undefined) return null
  if (!lesson)
    return (
      <Screen title="Pelajaran" back="/belajar">
        <AwaitingReview what="Pelajaran ini" />
      </Screen>
    )

  const finish = async (s: number) => {
    setScore(s)
    const minutes = Math.max(1, Math.round((Date.now() - startedAt.current) / 60_000))
    await completeLesson(lesson, s, Math.min(minutes, lesson.data!.minutes + 5))
    vibrate(30)
    setStep('result')
  }

  return (
    <div className="mx-auto flex h-full max-w-[560px] flex-col px-4 pt-[calc(12px+env(safe-area-inset-top))] pb-[calc(16px+env(safe-area-inset-bottom))]">
      <LessonTop lesson={lesson} step={step} />
      <div className="min-h-0 flex-1">
        {step === 'learn' && (lesson.data!.surah ? <SurahPractice lesson={lesson} onDone={() => finish(100)} /> : <Cards lesson={lesson} onDone={() => (buildQuiz(lesson.data!.units).length ? setStep('quiz') : finish(100))} />)}
        {step === 'quiz' && <Quiz lesson={lesson} onDone={finish} />}
        {step === 'result' && <Result lesson={lesson} score={score} />}
      </div>
    </div>
  )
}

function LessonTop({ lesson, step }: { lesson: Lesson; step: Step }) {
  const nav = useNavigate()
  return (
    <div className="flex items-center gap-3 pb-3">
      <button onClick={() => nav('/belajar')} aria-label="Tutup pelajaran" className="flex h-10 w-10 items-center justify-center rounded-full bg-surface shadow-sm">
        <Icon name="close" />
      </button>
      <div className="min-w-0 flex-1">
        <div className="text-[11px] font-bold tracking-[0.06em] text-green uppercase">
          Tahap {lesson.data!.tahap} · {lesson.data!.no} · {step === 'learn' ? 'Dengar & tiru' : step === 'quiz' ? 'Kuis' : 'Selesai'}
        </div>
        <div className="truncate text-[16px] font-bold">{lesson.title}</div>
      </div>
      <ReviewBadge item={lesson} />
    </div>
  )
}

function Cards({ lesson, onDone }: { lesson: Lesson; onDone: () => void }) {
  const units = lesson.data!.units
  const [i, setI] = useState(0)
  const [playing, setPlaying] = useState(false)
  const u = units[i]
  const rec = useRecorder(`${lesson.id}:${i}`)
  const latinOn = useSettings((s) => s.latinOn)
  const [showLatin, setShowLatin] = useState(latinOn)
  useEffect(() => setShowLatin(latinOn), [i, latinOn])

  const hear = () => {
    if (!u.audio) {
      toast('Audio contoh belum direkam ustadz')
      return
    }
    setPlaying(true)
    playAudio(u.audio, () => setPlaying(false))
  }

  return (
    <div className="flex h-full flex-col gap-4">
      <div className="flex gap-1">
        {units.map((_, k) => (
          <span key={k} className={`h-1.5 flex-1 rounded-full transition-colors ${k < i ? 'bg-green' : k === i ? 'bg-sage' : 'bg-line'}`} />
        ))}
      </div>
      {i === 0 && lesson.data!.tip && <div className="rounded-2xl bg-mint px-4 py-3 text-[14px] font-semibold text-emerald-dark">{lesson.data!.tip}</div>}
      <AnimatePresence mode="wait">
        <motion.div
          key={i}
          layoutId={i === 0 ? 'lesson-hero' : undefined}
          initial={{ opacity: 0, x: 40, rotate: 2 }}
          animate={{ opacity: 1, x: 0, rotate: 0 }}
          exit={{ opacity: 0, x: -40, rotate: -2 }}
          transition={{ type: 'spring', stiffness: 300, damping: 26 }}
          onClick={hear}
          className="card relative flex min-h-[260px] flex-1 cursor-pointer flex-col items-center justify-center gap-2"
        >
          <span className="ar text-[120px] leading-[1.3] text-ink">{u.ar}</span>
          <button onClick={(e) => (e.stopPropagation(), setShowLatin((s) => !s))} className="rounded-full px-3 py-1 text-[18px] font-bold text-green">
            {showLatin ? u.latin : 'Lihat cara baca'}
          </button>
          {u.note && <span className="px-6 text-center text-[13px] text-muted">{u.note}</span>}
          <span className="absolute top-4 right-4 flex items-center gap-1 text-[12px] font-semibold text-muted">
            {playing ? (
              <span className="flex h-5 items-center gap-[3px]">
                {[0, 0.2, 0.4].map((d) => (
                  <span key={d} className="wave-bar h-4" style={{ animationDelay: `${d}s` }} />
                ))}
              </span>
            ) : (
              <Icon name="speaker" size={18} />
            )}
            {u.audio ? 'Ketuk untuk dengar' : 'Audio menyusul'}
          </span>
        </motion.div>
      </AnimatePresence>

      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
        <button onClick={hear} disabled={!u.audio} className="flex h-14 flex-col items-center justify-center rounded-2xl bg-surface text-[12px] font-bold shadow-sm disabled:opacity-40">
          <Icon name="speaker" size={20} /> Contoh
        </button>
        <button
          onClick={rec.recording ? rec.stop : rec.start}
          aria-label={rec.recording ? 'Berhenti merekam' : 'Rekam suaraku'}
          className={`relative flex h-[76px] w-[76px] items-center justify-center rounded-full text-white ${rec.recording ? 'bg-danger' : 'bg-emerald'}`}
        >
          {rec.recording && <span className="pulse-ring absolute inset-0 rounded-full bg-danger" />}
          <Icon name={rec.recording ? 'stop' : 'mic'} size={30} fillOpacity={rec.recording ? 1 : undefined} />
        </button>
        <button
          onClick={() => rec.url && playAudio(rec.url)}
          disabled={!rec.url}
          className="flex h-14 flex-col items-center justify-center rounded-2xl bg-surface text-[12px] font-bold shadow-sm disabled:opacity-40"
        >
          <Icon name="play" size={20} /> Suaraku
        </button>
      </div>
      {rec.error && <div className="text-center text-[13px] text-danger">{rec.error}</div>}
      <div className="text-center text-[12px] text-faint">Rekaman hanya tersimpan di HP ini.</div>

      <div className="flex gap-3">
        <button onClick={() => setI(Math.max(0, i - 1))} disabled={i === 0} className="h-14 flex-1 rounded-2xl bg-surface text-[16px] font-bold shadow-sm disabled:opacity-40">
          Sebelumnya
        </button>
        <button
          onClick={() => {
            vibrate(5)
            if (i + 1 < units.length) setI(i + 1)
            else onDone()
          }}
          className="h-14 flex-[1.4] rounded-2xl bg-ink text-[16px] font-bold text-bg"
        >
          {i + 1 < units.length ? 'Lanjut' : 'Ke kuis'}
        </button>
      </div>
    </div>
  )
}

function Quiz({ lesson, onDone }: { lesson: Lesson; onDone: (score: number) => void }) {
  const qs = useMemo(() => buildQuiz(lesson.data!.units), [lesson])
  const [i, setI] = useState(0)
  const [picked, setPicked] = useState<string | null>(null)
  const [right, setRight] = useState(0)
  const q = qs[i]
  const answer = (opt: string) => {
    if (picked) return
    setPicked(opt)
    const ok = opt === q.answer
    vibrate(ok ? 10 : [30, 40, 30])
    if (ok) setRight((r) => r + 1)
  }
  const next = () => {
    if (i + 1 < qs.length) {
      setI(i + 1)
      setPicked(null)
    } else onDone(Math.round((right / qs.length) * 100))
  }
  return (
    <div className="flex h-full flex-col gap-4">
      <div className="text-center text-[15px] font-semibold text-muted">
        Soal {i + 1} dari {qs.length} · Lihat lalu pilih bunyinya
      </div>
      <motion.div key={i} initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="card flex min-h-[200px] flex-1 items-center justify-center">
        <span className="ar text-[110px] leading-[1.3]">{q.prompt}</span>
      </motion.div>
      <div className="grid grid-cols-2 gap-3">
        {q.options.map((o) => {
          const isRight = picked && o === q.answer
          const isWrong = picked === o && o !== q.answer
          return (
            <button
              key={o}
              onClick={() => answer(o)}
              className={`h-16 rounded-2xl border-2 text-[20px] font-bold ${isRight ? 'pop border-green bg-mint text-emerald-dark' : isWrong ? 'border-danger bg-[#FBE9E6] text-danger' : 'border-line bg-surface'}`}
            >
              {o}
            </button>
          )
        })}
      </div>
      <div className="h-6 text-center text-[15px] font-semibold">
        {picked && (picked === q.answer ? <span className="text-green">Benar, MasyaAllah</span> : <span className="text-muted">Jawabannya "{q.answer}". Tidak apa-apa, coba lagi nanti.</span>)}
      </div>
      <button onClick={next} disabled={!picked} className="h-14 rounded-2xl bg-ink text-[16px] font-bold text-bg disabled:opacity-30">
        {i + 1 < qs.length ? 'Lanjut' : 'Selesai'}
      </button>
    </div>
  )
}

function Result({ lesson, score }: { lesson: Lesson; score: number }) {
  const { lessons, done } = useLessons()
  const { streak } = useStreak()
  const nav = useNavigate()
  const next = nextLesson(lessons, done)
  return (
    <div className="flex h-full flex-col items-center justify-center gap-5 text-center">
      <motion.div initial={{ scale: 0.4, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 12 }}>
        <Ring pct={score / 100} size={150} stroke={14}>
          <div className="text-[36px] font-extrabold">{score}%</div>
          <div className="text-[12px] text-muted">benar</div>
        </Ring>
      </motion.div>
      <div>
        <div className="text-[28px] font-extrabold tracking-[-0.02em]">Alhamdulillah, selesai</div>
        <div className="mt-1 text-[15px] text-muted">
          {lesson.title} · istiqamah {streak.current} hari
        </div>
      </div>
      <div className="rounded-2xl bg-mint px-4 py-3 text-[14px] font-semibold text-emerald-dark">Sedikit tapi rutin lebih baik. Mau lanjut baca satu ayat di menu Quran?</div>
      <div className="flex w-full flex-col gap-2">
        {next && (
          <button onClick={() => nav(`/belajar/${next.id}`)} className="h-14 rounded-2xl bg-emerald text-[16px] font-bold text-white">
            Lanjut: {next.title}
          </button>
        )}
        <button onClick={() => nav('/quran/lanjut')} className="h-14 rounded-2xl bg-surface text-[16px] font-bold shadow-sm">
          Baca Quran
        </button>
        <button onClick={() => nav('/')} className="h-12 text-[15px] font-bold text-muted">
          Cukup untuk hari ini
        </button>
      </div>
    </div>
  )
}

function SurahPractice({ lesson, onDone }: { lesson: Lesson; onDone: () => void }) {
  const s = lesson.data!.surah!
  const [ayahs, setAyahs] = useState<Ayah[] | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [i, setI] = useState(0)
  const [playing, setPlaying] = useState(false)
  const rec = useRecorder(`${lesson.id}:${i}`)
  useEffect(() => {
    fetchSurah(s.number)
      .then((x) => setAyahs(x.ayahs.filter((a) => a.numberInSurah >= s.from && a.numberInSurah <= s.to)))
      .catch((e) => setErr(String(e.message ?? e)))
  }, [s.number, s.from, s.to])
  if (err) return <div className="card p-5 text-[14px] text-muted">Butuh internet untuk memuat surat pertama kali. {err}</div>
  if (!ayahs) return <div className="card h-40 animate-pulse" />
  const a = ayahs[i]
  return (
    <div className="flex h-full flex-col gap-4">
      <div className="flex gap-1">
        {ayahs.map((_, k) => (
          <span key={k} className={`h-1.5 flex-1 rounded-full ${k < i ? 'bg-green' : k === i ? 'bg-sage' : 'bg-line'}`} />
        ))}
      </div>
      <div className="card flex flex-1 flex-col justify-center gap-3 p-6">
        <div className="ar text-center text-[34px]">{a.arabic}</div>
        <div className="text-center text-[14px] text-muted">{a.translation}</div>
      </div>
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
        <button
          onClick={() => {
            setPlaying(true)
            playAudio(ayahAudio(a.number), () => setPlaying(false))
          }}
          className="flex h-14 flex-col items-center justify-center rounded-2xl bg-surface text-[12px] font-bold shadow-sm"
        >
          <Icon name={playing ? 'pause' : 'speaker'} size={20} /> Contoh
        </button>
        <button onClick={rec.recording ? rec.stop : rec.start} aria-label={rec.recording ? 'Berhenti merekam' : 'Rekam suaraku'} className={`relative flex h-[76px] w-[76px] items-center justify-center rounded-full text-white ${rec.recording ? 'bg-danger' : 'bg-emerald'}`}>
          {rec.recording && <span className="pulse-ring absolute inset-0 rounded-full bg-danger" />}
          <Icon name={rec.recording ? 'stop' : 'mic'} size={30} />
        </button>
        <button onClick={() => rec.url && playAudio(rec.url)} disabled={!rec.url} className="flex h-14 flex-col items-center justify-center rounded-2xl bg-surface text-[12px] font-bold shadow-sm disabled:opacity-40">
          <Icon name="play" size={20} /> Suaraku
        </button>
      </div>
      <button onClick={() => (i + 1 < ayahs.length ? setI(i + 1) : onDone())} className="h-14 rounded-2xl bg-ink text-[16px] font-bold text-bg">
        {i + 1 < ayahs.length ? 'Ayat berikutnya' : 'Selesai'}
      </button>
    </div>
  )
}
