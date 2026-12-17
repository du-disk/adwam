import { useLiveQuery } from 'dexie-react-hooks'
import { motion } from 'motion/react'
import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'
import { Icon, type IconName } from '../components/Icon'
import { Empty, Ring, Screen, Segmented, Sheet, SourceChips, toast, vibrate } from '../components/ui'
import { db, save, softDelete, today, uid, type KurbanAnimal, type SedekahCategory } from '../lib/db'
import { ANIMALS, kurbanPlan, rupiah, rupiahShort } from '../lib/habits'
import { nextIdulAdha } from '../lib/hijri'
import { useContentItem } from '../lib/content'
import { useSettings } from '../state/settings'

const CATS: Record<SedekahCategory, { label: string; icon: IconName; fg: string; bg: string }> = {
  masjid: { label: 'Masjid', icon: 'masjid', fg: '#2F6F5A', bg: '#E6EDE8' },
  yatim: { label: 'Anak yatim', icon: 'yatim', fg: '#A88B55', bg: '#F2EDE2' },
  keluarga: { label: 'Keluarga', icon: 'keluarga', fg: '#5E8C78', bg: '#ECF1EE' },
  umum: { label: 'Umum', icon: 'coin', fg: '#8A6A2E', bg: '#F4EEE2' },
}

export default function Catatan() {
  const [params, setParams] = useSearchParams()
  const tab = (params.get('tab') as 'sedekah' | 'kurban') ?? 'sedekah'
  const [adding, setAdding] = useState(params.get('add') === '1')
  const { hideAmounts, set } = useSettings()
  useEffect(() => {
    if (params.get('add') === '1') setAdding(true)
  }, [params])
  const close = () => {
    setAdding(false)
    params.delete('add')
    setParams(params, { replace: true })
  }
  return (
    <Screen
      title="Catatan"
      subtitle="Catatan pribadi. Tidak ada uang yang lewat aplikasi."
      back="/"
      right={
        <button onClick={() => set({ hideAmounts: !hideAmounts })} aria-label={hideAmounts ? 'Tampilkan nominal' : 'Sembunyikan nominal'} className="glass flex h-10 w-10 items-center justify-center rounded-full">
          <Icon name={hideAmounts ? 'eyeOff' : 'eye'} size={20} />
        </button>
      }
    >
      <Segmented
        value={tab}
        onChange={(v) => setParams({ tab: v }, { replace: true })}
        options={[
          { value: 'sedekah', label: 'Sedekah' },
          { value: 'kurban', label: 'Tabungan kurban' },
        ]}
      />
      {tab === 'sedekah' ? <SedekahTab onAdd={() => setAdding(true)} /> : <KurbanTab onAdd={() => setAdding(true)} />}
      <AddSheet open={adding} kind={tab} onClose={close} />
    </Screen>
  )
}

function SedekahTab({ onAdd }: { onAdd: () => void }) {
  const { hideAmounts: hide, sedekahMonthlyTarget, set } = useSettings()
  const [month, setMonth] = useState(today().slice(0, 7))
  const rows = useLiveQuery(() => db.sedekah.filter((s) => !s.deleted && s.date.startsWith(month)).toArray(), [month]) ?? []
  const total = rows.reduce((a, r) => a + r.amount, 0)
  const days = new Set(rows.map((r) => r.date))
  const hadith = useContentItem('hadith.sedekah-tidak-mengurangi')
  const [y, m] = month.split('-').map(Number)
  const first = new Date(y, m - 1, 1)
  const daysInMonth = new Date(y, m, 0).getDate()
  const offset = (first.getDay() + 6) % 7
  const shift = (d: number) => {
    const t = new Date(y, m - 1 + d, 1)
    setMonth(`${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}`)
  }
  const sorted = [...rows].sort((a, b) => b.date.localeCompare(a.date))

  return (
    <>
      <div className="card flex items-center gap-4 p-5">
        <Ring pct={sedekahMonthlyTarget ? total / sedekahMonthlyTarget : 0} size={96} stroke={10} color="#2F6F5A">
          <span className="text-[17px] font-extrabold">{sedekahMonthlyTarget ? Math.min(999, Math.round((total / sedekahMonthlyTarget) * 100)) : 0}%</span>
        </Ring>
        <div className="flex-1">
          <div className="text-[13px] font-semibold text-muted">{first.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })}</div>
          <div className="text-[26px] font-extrabold tracking-[-0.02em] tabular-nums">{rupiah(total, hide)}</div>
          <button
            className="text-[13px] font-semibold text-green"
            onClick={() => {
              const v = prompt('Target sedekah per bulan (Rp)', String(sedekahMonthlyTarget))
              if (v != null && !isNaN(Number(v.replace(/\D/g, '')))) set({ sedekahMonthlyTarget: Number(v.replace(/\D/g, '')) })
            }}
          >
            Target {rupiahShort(sedekahMonthlyTarget, hide)} · ubah
          </button>
        </div>
      </div>

      <div className="card p-4">
        <div className="mb-3 flex items-center justify-between">
          <button onClick={() => shift(-1)} aria-label="Bulan sebelumnya" className="flex h-9 w-9 items-center justify-center rounded-full">
            <Icon name="back" size={18} />
          </button>
          <div className="text-[15px] font-bold">{first.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })}</div>
          <button onClick={() => shift(1)} aria-label="Bulan berikutnya" className="flex h-9 w-9 items-center justify-center rounded-full">
            <Icon name="chevron" size={18} />
          </button>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-bold text-faint">
          {['S', 'S', 'R', 'K', 'J', 'S', 'M'].map((d, i) => (
            <div key={i}>{d}</div>
          ))}
          {Array.from({ length: offset }).map((_, i) => (
            <div key={`o${i}`} />
          ))}
          {Array.from({ length: daysInMonth }).map((_, i) => {
            const date = `${month}-${String(i + 1).padStart(2, '0')}`
            const has = days.has(date)
            const isToday = date === today()
            return (
              <div key={date} className={`flex aspect-square items-center justify-center rounded-full text-[13px] font-semibold ${has ? 'bg-green text-white' : isToday ? 'border-2 border-sage text-ink' : 'text-muted'}`}>
                {i + 1}
              </div>
            )
          })}
        </div>
        <div className="mt-3 text-center text-[13px] text-muted">{days.size} hari bersedekah bulan ini</div>
      </div>

      <button onClick={onAdd} className="flex h-14 items-center justify-center gap-2 rounded-2xl bg-green text-[16px] font-bold text-white">
        <Icon name="plus" size={20} /> Catat sedekah
      </button>

      {sorted.length === 0 ? (
        <Empty>Belum ada catatan bulan ini.</Empty>
      ) : (
        <div className="card divide-y divide-line">
          {sorted.map((r) => {
            const c = CATS[r.category] ?? CATS.umum
            return (
              <div key={r.id} className="flex items-center gap-3 px-4 py-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl" style={{ background: c.bg, color: c.fg }}>
                  <Icon name={c.icon} size={19} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[15px] font-bold">{r.note || c.label}</div>
                  <div className="text-[12px] text-muted">{new Date(r.date + 'T12:00').toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short' })}</div>
                </div>
                <div className="text-[15px] font-bold tabular-nums">{rupiah(r.amount, hide)}</div>
                <button
                  aria-label="Hapus catatan"
                  onClick={async () => {
                    if (confirm('Hapus catatan ini?')) await softDelete(db.sedekah, r.id)
                  }}
                  className="flex h-8 w-8 items-center justify-center rounded-full text-faint"
                >
                  <Icon name="close" size={16} />
                </button>
              </div>
            )
          })}
        </div>
      )}

      {hadith && (
        <div className="card flex flex-col gap-2 p-4">
          {hadith.arabic && <div className="ar text-right text-[24px]">{hadith.arabic}</div>}
          <div className="text-[14px]">"{hadith.translation}"</div>
          <SourceChips sources={hadith.sources} />
        </div>
      )}
    </>
  )
}

function KurbanTab({ onAdd }: { onAdd: () => void }) {
  const hide = useSettings((s) => s.hideAmounts)
  const plan = useLiveQuery(async () => (await db.kurban_plan.get('plan')) ?? null, [])
  const deposits = useLiveQuery(() => db.kurban_deposit.filter((d) => !d.deleted).toArray(), []) ?? []
  const [editing, setEditing] = useState(false)
  if (plan === undefined) return null
  if (editing || !plan || plan.deleted) return <PlanSetup onDone={() => setEditing(false)} />

  const saved = deposits.reduce((a, d) => a + d.amount, 0)
  const eid = new Date(plan.eid_date)
  const k = kurbanPlan(plan.target, saved, eid)
  const an = ANIMALS[plan.animal]
  return (
    <>
      <div className="card flex items-center gap-5 overflow-hidden p-5">
        <Jar pct={k.pct} />
        <div className="flex-1">
          <div className="text-[13px] font-semibold text-muted">{an.label}</div>
          <div className="text-[26px] font-extrabold tracking-[-0.02em] tabular-nums">{rupiah(saved, hide)}</div>
          <div className="text-[13px] text-muted">dari {rupiah(plan.target, hide)}</div>
          <div className="mt-2 text-[13px] font-semibold text-gold-dark">
            Idul Adha ~{eid.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })} · {k.daysLeft} hari lagi
          </div>
        </div>
      </div>
      {k.remaining > 0 ? (
        <div className="grid grid-cols-2 gap-3">
          <div className="card p-4">
            <div className="text-[12px] font-bold text-muted">Saran per minggu</div>
            <div className="text-[20px] font-extrabold tabular-nums">{rupiahShort(k.perWeek, hide)}</div>
            <div className="text-[12px] text-faint">{k.weeksLeft} minggu lagi</div>
          </div>
          <div className="card p-4">
            <div className="text-[12px] font-bold text-muted">Saran per bulan</div>
            <div className="text-[20px] font-extrabold tabular-nums">{rupiahShort(k.perMonth, hide)}</div>
            <div className="text-[12px] text-faint">{k.monthsLeft} bulan lagi</div>
          </div>
        </div>
      ) : (
        <div className="card pop bg-mint p-4 text-[15px] font-bold text-emerald-dark">MasyaAllah, target tabungan kurban tercapai.</div>
      )}
      <button onClick={onAdd} className="flex h-14 items-center justify-center gap-2 rounded-2xl bg-gold-dark text-[16px] font-bold text-white">
        <Icon name="plus" size={20} /> Catat setoran
      </button>
      {deposits.length === 0 ? (
        <Empty>Belum ada setoran. Mulai dari yang kecil.</Empty>
      ) : (
        <div className="card divide-y divide-line">
          {[...deposits]
            .sort((a, b) => b.date.localeCompare(a.date))
            .map((d) => (
              <div key={d.id} className="flex items-center gap-3 px-4 py-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-cream text-gold-dark">
                  <Icon name="box" size={19} />
                </span>
                <div className="flex-1">
                  <div className="text-[15px] font-bold">{d.note || 'Setoran'}</div>
                  <div className="text-[12px] text-muted">{new Date(d.date + 'T12:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}</div>
                </div>
                <div className="text-[15px] font-bold tabular-nums">{rupiah(d.amount, hide)}</div>
                <button aria-label="Hapus setoran" onClick={async () => confirm('Hapus setoran ini?') && softDelete(db.kurban_deposit, d.id)} className="flex h-8 w-8 items-center justify-center rounded-full text-faint">
                  <Icon name="close" size={16} />
                </button>
              </div>
            ))}
        </div>
      )}
      <button onClick={() => setEditing(true)} className="mx-auto h-11 text-[14px] font-bold text-muted">
        Ubah rencana kurban
      </button>
      <div className="px-1 text-[12px] text-faint">Tanggal Idul Adha adalah perkiraan kalender Umm al-Qura. Tanggal resmi mengikuti penetapan pemerintah. Harga hewan bisa diubah sesuai harga di daerahmu.</div>
    </>
  )
}

function Jar({ pct }: { pct: number }) {
  return (
    <svg width="92" height="112" viewBox="0 0 92 112" role="img" aria-label={`Tabungan ${pct}%`}>
      <defs>
        <clipPath id="jar">
          <path d="M18 24h56v8c8 6 10 14 10 24v40a12 12 0 0 1-12 12H20A12 12 0 0 1 8 96V56c0-10 2-18 10-24z" />
        </clipPath>
      </defs>
      <rect x="22" y="10" width="48" height="12" rx="4" fill="#C4A877" />
      <path d="M18 24h56v8c8 6 10 14 10 24v40a12 12 0 0 1-12 12H20A12 12 0 0 1 8 96V56c0-10 2-18 10-24z" fill="#F4EEE2" stroke="#C4A877" strokeWidth="2" />
      <g clipPath="url(#jar)">
        <motion.rect x="0" width="92" height="112" fill="#E3CD9A" initial={{ y: 112 }} animate={{ y: 108 - (pct / 100) * 84 }} transition={{ type: 'spring', stiffness: 40, damping: 12 }} />
        {[20, 38, 56, 74].map((x, i) => (
          <motion.circle key={x} cx={x} r="6" fill="#B8975A" initial={{ cy: 120 }} animate={{ cy: 102 - ((pct / 100) * 84 * (i % 2 ? 0.5 : 0.8)) / 2 }} transition={{ delay: i * 0.1, type: 'spring' }} opacity={pct > i * 20 ? 0.8 : 0} />
        ))}
      </g>
      <text x="46" y="70" textAnchor="middle" fontSize="18" fontWeight="800" fill="#6E4B0C">
        {pct}%
      </text>
    </svg>
  )
}

function PlanSetup({ onDone }: { onDone: () => void }) {
  const existing = useLiveQuery(() => db.kurban_plan.get('plan'), [])
  const [animal, setAnimal] = useState<KurbanAnimal>('kambing')
  const [target, setTarget] = useState(ANIMALS.kambing.price)
  useEffect(() => {
    if (existing && !existing.deleted) {
      setAnimal(existing.animal)
      setTarget(existing.target)
    }
  }, [existing])
  const eid = useMemo(() => nextIdulAdha(), [])
  return (
    <div className="card flex flex-col gap-4 p-5">
      <div className="text-[20px] font-extrabold">Rencana kurban</div>
      <div className="grid grid-cols-2 gap-2">
        {(Object.keys(ANIMALS) as KurbanAnimal[]).map((k) => (
          <button
            key={k}
            onClick={() => {
              setAnimal(k)
              setTarget(ANIMALS[k].price)
            }}
            className={`rounded-2xl border-2 p-3 text-left ${animal === k ? 'border-gold-dark bg-cream' : 'border-line'}`}
          >
            <div className="text-[15px] font-bold">{ANIMALS[k].label}</div>
            <div className="text-[12px] text-muted">{ANIMALS[k].note}</div>
            <div className="mt-1 text-[13px] font-semibold text-gold-dark">~{rupiahShort(ANIMALS[k].price)}</div>
          </button>
        ))}
      </div>
      <label className="flex flex-col gap-1">
        <span className="text-[13px] font-semibold text-muted">Target tabungan (Rp)</span>
        <input inputMode="numeric" value={target.toLocaleString('id-ID')} onChange={(e) => setTarget(Number(e.target.value.replace(/\D/g, '')) || 0)} className="h-12 rounded-2xl bg-soft px-4 text-[18px] font-bold outline-none" />
      </label>
      <div className="text-[13px] text-muted">Idul Adha berikutnya diperkirakan {eid.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}.</div>
      <button
        onClick={async () => {
          await save(db.kurban_plan, { id: 'plan', animal, target, eid_date: eid.toISOString().slice(0, 10) })
          vibrate(10)
          toast('Rencana kurban disimpan')
          onDone()
        }}
        className="h-14 rounded-2xl bg-gold-dark text-[16px] font-bold text-white"
      >
        Simpan rencana
      </button>
    </div>
  )
}

function AddSheet({ open, kind, onClose }: { open: boolean; kind: 'sedekah' | 'kurban'; onClose: () => void }) {
  const [amount, setAmount] = useState('')
  const [cat, setCat] = useState<SedekahCategory>('masjid')
  const [note, setNote] = useState('')
  const [date, setDate] = useState(today())
  useEffect(() => {
    if (open) {
      setAmount('')
      setNote('')
      setDate(today())
    }
  }, [open])
  const n = Number(amount || 0)
  const press = (k: string) => {
    vibrate(3)
    if (k === '⌫') setAmount((a) => a.slice(0, -1))
    else if (amount.length < 10) setAmount((a) => (a === '' && (k === '0' || k === '000') ? a : a + k))
  }
  const submit = async () => {
    if (!n) return
    if (kind === 'sedekah') await save(db.sedekah, { id: uid(), date, amount: n, category: cat, note: note.trim() })
    else await save(db.kurban_deposit, { id: uid(), date, amount: n, note: note.trim() })
    vibrate(20)
    toast(kind === 'sedekah' ? 'Sedekah tercatat. Semoga berkah' : 'Setoran kurban tercatat')
    onClose()
  }
  return (
    <Sheet open={open} onClose={onClose} label={kind === 'sedekah' ? 'Catat sedekah' : 'Catat setoran kurban'}>
      <div className="flex flex-col gap-3">
        <div className="text-[12px] font-bold tracking-[0.06em] text-muted uppercase">{kind === 'sedekah' ? 'Catat sedekah' : 'Setoran kurban'}</div>
        <div className="text-center text-[40px] font-extrabold tracking-[-0.03em] tabular-nums">{rupiah(n)}</div>
        {kind === 'sedekah' && (
          <div className="grid grid-cols-4 gap-2">
            {(Object.keys(CATS) as SedekahCategory[]).map((k) => (
              <button key={k} onClick={() => setCat(k)} className="flex flex-col items-center gap-1 rounded-2xl border-2 py-2 text-[11px] font-bold" style={{ borderColor: cat === k ? CATS[k].fg : 'var(--color-line)', background: cat === k ? CATS[k].bg : undefined }}>
                <Icon name={CATS[k].icon} size={20} style={{ color: CATS[k].fg }} />
                {CATS[k].label}
              </button>
            ))}
          </div>
        )}
        <div className="flex gap-2">
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Catatan (opsional)" className="h-11 min-w-0 flex-1 rounded-2xl bg-soft px-4 text-[15px] outline-none" aria-label="Catatan" />
          <input type="date" value={date} max={today()} onChange={(e) => setDate(e.target.value)} className="h-11 rounded-2xl bg-soft px-3 text-[14px] outline-none" aria-label="Tanggal" />
        </div>
        <div className="grid grid-cols-3 gap-2">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', '000', '0', '⌫'].map((k) => (
            <button key={k} onClick={() => press(k)} className="h-14 rounded-2xl bg-soft text-[22px] font-bold" aria-label={k === '⌫' ? 'Hapus angka' : k}>
              {k}
            </button>
          ))}
        </div>
        <button disabled={!n} onClick={submit} className={`h-14 rounded-2xl text-[16px] font-bold text-white disabled:opacity-40 ${kind === 'sedekah' ? 'bg-green' : 'bg-gold-dark'}`}>
          Simpan
        </button>
      </div>
    </Sheet>
  )
}
