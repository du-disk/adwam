import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { Icon, MosqueSilhouette } from '../components/Icon'
import { Segmented, toast } from '../components/ui'
import { enablePush, isIOS, isStandalone } from '../lib/push'
import { DEMO } from '../lib/supabase'
import { GOOGLE_WEB_CLIENT_ID, renderGoogleButton } from '../lib/googleWeb'
import { isNative } from '../lib/native'
import { useAuth } from '../state/auth'
import { useSettings, type Goal } from '../state/settings'
import { CityList, useGps } from './LocationPicker'

const GOALS: { v: Goal; title: string; sub: string }[] = [
  { v: 'nol', title: 'Belajar baca Quran dari nol', sub: 'Mulai dari huruf hijaiyah' },
  { v: 'lancar', title: 'Melancarkan bacaan', sub: 'Sudah bisa, ingin lebih lancar dan bertajwid' },
  { v: 'disiplin', title: 'Disiplin ibadah', sub: 'Sholat tepat waktu, dzikir, tilawah rutin' },
  { v: 'ramadhan', title: 'Persiapan Ramadhan', sub: 'Siapkan bacaan dan kebiasaan sebelum Ramadhan' },
]

export function Welcome() {
  const { signIn } = useAuth()
  const [busy, setBusy] = useState(false)
  // On the website use Google's own button: its popup names this site instead of the Supabase address.
  const gisRef = useRef<HTMLDivElement>(null)
  const [gis, setGis] = useState(!DEMO && !isNative && !!GOOGLE_WEB_CLIENT_ID)
  useEffect(() => {
    if (!gis || !gisRef.current) return
    const el = gisRef.current
    renderGoogleButton(el, el.clientWidth, (m) => toast(m)).catch(() => setGis(false))
  }, [gis])
  return (
    <div className="relative flex h-full flex-col overflow-hidden bg-[linear-gradient(170deg,#1F2833_0%,#29323E_55%,#3C5966_100%)] text-white">
      <svg className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
        {Array.from({ length: 30 }).map((_, i) => (
          <circle key={i} cx={`${(i * 41) % 100}%`} cy={`${(i * 29) % 60}%`} r={i % 4 ? 1 : 1.7} fill="#fff" className="twinkle" style={{ animationDelay: `${(i % 7) * 0.4}s` }} />
        ))}
      </svg>
      <MosqueSilhouette className="pointer-events-none absolute inset-x-0 bottom-0 h-[140px] w-full" />
      <div className="relative mx-auto flex w-full max-w-[480px] flex-1 flex-col justify-center gap-6 px-6 pt-[env(safe-area-inset-top)]">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }} className="flex flex-col gap-3">
          <div className="ar text-[44px] leading-none text-sand">أَدْوَمُهَا</div>
          <h1 className="m-0 text-[44px] leading-[1.05] font-extrabold tracking-[-0.035em]">Adwam</h1>
          <p className="m-0 max-w-[320px] text-[17px] leading-relaxed text-[#CFE0D8]">Belajar baca Quran dan menjaga ibadah harian, sedikit demi sedikit tapi rutin.</p>
        </motion.div>
        <motion.ul initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }} className="m-0 flex list-none flex-col gap-2.5 p-0 text-[15px] text-[#E4F1EB]">
          {['Pelajaran 5–10 menit, dengar lalu tirukan', 'Jadwal sholat, kiblat, dan dzikir', 'Quran dengan audio, terjemahan, dan tajwid', 'Catatan sedekah dan tabungan kurban'].map((t) => (
            <li key={t} className="flex items-center gap-2.5">
              <Icon name="check" size={18} className="text-sand" strokeWidth={2.6} />
              {t}
            </li>
          ))}
        </motion.ul>
      </div>
      <div className="relative mx-auto w-full max-w-[480px] px-6 pb-[calc(170px+env(safe-area-inset-bottom))]">
        {gis && <div ref={gisRef} className="flex h-14 w-full items-center justify-center [color-scheme:light]" />}
        <button
          disabled={busy}
          onClick={async () => {
            setBusy(true)
            try {
              await signIn()
            } catch (e) {
              toast((e as Error).message)
            }
            setBusy(false)
          }}
          className={`${gis ? 'hidden' : 'flex'} h-14 w-full items-center justify-center gap-3 rounded-2xl bg-white text-[16px] font-bold text-[#1F2833] disabled:opacity-70`}
        >
          <GoogleG /> {busy ? 'Membuka Google…' : 'Masuk dengan Google'}
        </button>
        {DEMO && <div className="mt-2 text-center text-[12px] text-[#CFE0D8]">Mode coba: Supabase belum diatur, data hanya tersimpan di HP ini.</div>}
      </div>
    </div>
  )
}

function GoogleG() {
  return (
    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.6-.4-3.9z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z" />
    </svg>
  )
}

/** Steps after login. */
export function Onboarding() {
  const s = useSettings()
  const nav = useNavigate()
  const [step, setStep] = useState(0)
  const { locate, busy } = useGps()
  const [knows, setKnows] = useState<'belum' | 'sedikit' | 'lancar' | null>(null)
  const [showCities, setShowCities] = useState(false)

  const finish = () => {
    s.set({ onboarded: true })
    nav('/', { replace: true })
  }
  const steps: { title: string; sub?: string; body: ReactNode; next?: () => void; nextLabel?: string; canNext?: boolean }[] = [
    {
      title: 'Apa tujuanmu?',
      sub: 'Bisa diubah kapan saja.',
      canNext: true,
      body: (
        <div className="flex flex-col gap-2">
          {GOALS.map((g) => (
            <button key={g.v} onClick={() => s.set({ goal: g.v })} className={`rounded-2xl border-2 p-4 text-left ${s.goal === g.v ? 'border-emerald bg-mint' : 'border-line bg-surface'}`}>
              <div className="text-[16px] font-bold">{g.title}</div>
              <div className="text-[13px] text-muted">{g.sub}</div>
            </button>
          ))}
        </div>
      ),
    },
    {
      title: 'Kenal huruf ini?',
      sub: 'Supaya kamu mulai dari tahap yang pas.',
      canNext: !!knows,
      next: () => {
        s.set({ startTahap: knows === 'lancar' ? 6 : knows === 'sedikit' ? 2 : 1 })
        setStep(step + 1)
      },
      body: (
        <div className="flex flex-col gap-4">
          <div className="card ar py-4 text-center text-[44px]">بَ تِ ثُ جَ خَلَقَ</div>
          {(
            [
              ['belum', 'Belum kenal', 'Mulai Tahap 1: huruf hijaiyah'],
              ['sedikit', 'Kenal huruf, belum lancar', 'Mulai Tahap 2: harakat'],
              ['lancar', 'Sudah bisa membaca', 'Mulai Tahap 6: tajwid dasar'],
            ] as const
          ).map(([v, t, sub]) => (
            <button key={v} onClick={() => setKnows(v)} className={`rounded-2xl border-2 p-4 text-left ${knows === v ? 'border-emerald bg-mint' : 'border-line bg-surface'}`}>
              <div className="text-[16px] font-bold">{t}</div>
              <div className="text-[13px] text-muted">{sub}</div>
            </button>
          ))}
        </div>
      ),
    },
    {
      title: 'Target harian',
      sub: 'Sedikit tapi rutin. Pengingat akan mengarah ke pelajaran berikutnya.',
      canNext: true,
      body: (
        <div className="flex flex-col gap-5">
          <div>
            <div className="mb-2 text-[15px] font-semibold">Menit per hari</div>
            <Segmented value={s.dailyMinutes} onChange={(v) => s.set({ dailyMinutes: v })} options={[5, 10, 15, 20].map((v) => ({ value: v, label: `${v}` }))} />
          </div>
          <label className="flex items-center justify-between">
            <span className="text-[15px] font-semibold">Jam pengingat ngaji</span>
            <input type="time" value={s.ngajiTime} onChange={(e) => s.set({ ngajiTime: e.target.value })} className="rounded-xl bg-soft px-3 py-2 text-[17px] font-bold" />
          </label>
        </div>
      ),
    },
    {
      title: 'Lokasi untuk jadwal sholat',
      sub: 'Jadwal dihitung di HP. Lokasi tidak dikirim ke mana pun kecuali untuk pengingat.',
      canNext: true,
      body: (
        <div className="flex flex-col gap-3">
          <button disabled={busy} onClick={async () => (await locate()) && setStep(step + 1)} className="flex h-14 items-center justify-center gap-2 rounded-2xl bg-green text-[16px] font-bold text-white disabled:opacity-60">
            <Icon name="pin" size={18} /> {busy ? 'Mencari lokasi…' : 'Izinkan lokasi'}
          </button>
          <button onClick={() => setShowCities((v) => !v)} className="h-12 text-[15px] font-bold text-green">
            Pilih kota manual (sekarang: {s.place.name})
          </button>
          {showCities && <CityList onPick={() => setStep(step + 1)} />}
        </div>
      ),
    },
    {
      title: 'Pasang di layar utama',
      sub: 'Supaya Adwam terbuka seperti aplikasi dan bisa mengirim pengingat.',
      nextLabel: 'Selesai',
      canNext: true,
      next: finish,
      body: (
        <div className="flex flex-col gap-3">
          <div className="card flex flex-col gap-2 p-4 text-[15px]">
            {isIOS() ? (
              <>
                <b>iPhone (Safari)</b>
                <span>1. Ketuk tombol Bagikan (kotak dengan panah ke atas).</span>
                <span>2. Pilih "Tambahkan ke Layar Utama".</span>
                <span>3. Buka Adwam dari ikon di layar utama, lalu aktifkan notifikasi di Profil. Notifikasi butuh iOS 16.4 ke atas.</span>
              </>
            ) : (
              <>
                <b>Android (Chrome)</b>
                <span>1. Ketuk menu ⋮ di kanan atas.</span>
                <span>2. Pilih "Instal aplikasi" atau "Tambahkan ke layar utama".</span>
              </>
            )}
          </div>
          {(!isIOS() || isStandalone()) && (
            <button
              onClick={async () => {
                const r = await enablePush()
                toast(r === 'ok' ? 'Notifikasi aktif' : r === 'denied' ? 'Izin ditolak, bisa diaktifkan nanti di Profil' : r === 'no-server' ? 'Izin diberikan' : 'Belum didukung di browser ini')
              }}
              className="flex h-14 items-center justify-center gap-2 rounded-2xl bg-surface text-[16px] font-bold shadow-sm"
            >
              <Icon name="bell" size={18} /> Izinkan notifikasi
            </button>
          )}
        </div>
      ),
    },
  ]
  const cur = steps[step]
  return (
    <div className="mx-auto flex h-full max-w-[520px] flex-col px-5 pt-[calc(20px+env(safe-area-inset-top))] pb-[calc(20px+env(safe-area-inset-bottom))]">
      <div className="flex gap-1.5">
        {steps.map((_, i) => (
          <span key={i} className={`h-1.5 flex-1 rounded-full transition-colors ${i <= step ? 'bg-emerald' : 'bg-line'}`} />
        ))}
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={step} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }} transition={{ type: 'spring', stiffness: 320, damping: 30 }} className="no-scrollbar flex-1 overflow-y-auto pt-8">
          <h1 className="m-0 text-[30px] leading-tight font-extrabold tracking-[-0.03em]">{cur.title}</h1>
          {cur.sub && <p className="mt-2 mb-6 text-[15px] text-muted">{cur.sub}</p>}
          {cur.body}
        </motion.div>
      </AnimatePresence>
      <div className="flex gap-3 pt-4">
        {step > 0 && (
          <button onClick={() => setStep(step - 1)} className="h-14 flex-1 rounded-2xl bg-surface text-[16px] font-bold shadow-sm">
            Kembali
          </button>
        )}
        <button disabled={cur.canNext === false} onClick={cur.next ?? (() => setStep(step + 1))} className="h-14 flex-[1.6] rounded-2xl bg-ink text-[16px] font-bold text-bg disabled:opacity-30">
          {cur.nextLabel ?? 'Lanjut'}
        </button>
      </div>
      {step < steps.length - 1 && (
        <button onClick={finish} className="mx-auto mt-2 h-10 text-[14px] font-semibold text-muted">
          Lewati
        </button>
      )}
    </div>
  )
}
