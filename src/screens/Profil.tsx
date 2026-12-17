import { useLiveQuery } from 'dexie-react-hooks'
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { Icon, type IconName } from '../components/Icon'
import { Screen, SectionLabel, Segmented, Sheet, SourceChips, Toggle, toast } from '../components/ui'
import { useContent } from '../lib/content'
import { useAppConfig } from '../lib/config'
import { db } from '../lib/db'
import { nextRamadhan } from '../lib/hijri'
import { useStreak } from '../lib/hooks'
import { useLessons } from '../lib/learn'
import { enablePush, isIOS, isStandalone, syncReminderPrefs } from '../lib/push'
import { DEMO } from '../lib/supabase'
import { useAuth, type Role } from '../state/auth'
import { useSettings } from '../state/settings'
import { LocationPicker } from './LocationPicker'

const ROLE_LABEL: Record<Role, string> = { user: 'Pengguna', ustadz: 'Ustadz (pemeriksa konten)', admin: 'Admin' }

export function Profil() {
  const { profile, signOut, setDemoRole } = useAuth()
  const s = useSettings()
  const { streak } = useStreak()
  const { done } = useLessons()
  const ayat = useLiveQuery(() => db.read_ayah.count(), []) ?? 0
  const [pickLoc, setPickLoc] = useState(false)
  const [coffee, setCoffee] = useState(false)

  const badges: [string, IconName, boolean][] = [
    ['7 hari istiqamah', 'target', streak.best >= 7],
    ['Tahap 1 selesai', 'belajar', [...done].filter((d) => d.startsWith('lesson.t1.')).length >= 7],
    ['100 ayat', 'quran', ayat >= 100],
    ['30 hari istiqamah', 'lantern', streak.best >= 30],
  ]

  return (
    <Screen title="Profil" back="/">
      <div className="card flex items-center gap-4 p-5">
        <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-full bg-mint text-[26px] font-extrabold text-emerald">
          {profile?.avatar_url ? <img src={profile.avatar_url} alt="" className="h-full w-full object-cover" /> : profile?.name?.[0]}
        </div>
        <div className="flex-1">
          <div className="text-[20px] font-extrabold">{profile?.name}</div>
          <div className="text-[13px] text-muted">{ROLE_LABEL[profile?.role ?? 'user']}</div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <Stat value={streak.current} label="hari istiqamah" />
        <Stat value={done.size} label="pelajaran" />
        <Stat value={ayat} label="ayat dibaca" />
      </div>

      <div className="card grid grid-cols-4 gap-2 p-4">
        {badges.map(([name, icon, on]) => (
          <button key={name} onClick={() => toast(on ? `Lencana: ${name}` : `Belum terbuka: ${name}`)} className="flex flex-col items-center gap-1.5 text-center" style={{ opacity: on ? 1 : 0.45 }}>
            <span className={`flex h-12 w-12 items-center justify-center rounded-2xl ${on ? 'bg-mint-2 text-green' : 'bg-soft text-faint'}`}>
              <Icon name={icon} />
            </span>
            <span className="text-[11px] leading-tight font-semibold">{name}</span>
          </button>
        ))}
      </div>

      {(profile?.role === 'ustadz' || profile?.role === 'admin') && (
        <Link to="/ustadz" className="card flex items-center gap-3 bg-night p-4 text-white">
          <Icon name="shield" />
          <div className="flex-1">
            <div className="text-[16px] font-bold">Review konten</div>
            <div className="text-[13px] text-[#CFE0D8]">Periksa dalil, sumber, dan derajat sebelum terbit</div>
          </div>
          <Icon name="chevron" />
        </Link>
      )}
      {profile?.role === 'admin' && (
        <Link to="/admin" className="card flex items-center gap-3 p-4">
          <Icon name="gear" className="text-muted" />
          <div className="flex-1 text-[16px] font-bold">Pengaturan aplikasi (admin)</div>
          <Icon name="chevron" className="text-faint" />
        </Link>
      )}

      <SectionLabel>Belajar & pengingat</SectionLabel>
      <div className="card divide-y divide-line">
        <RowLink to="/profil/target" icon="target" label="Target belajar" value={`${s.dailyMinutes} mnt · ${s.daysPerWeek} hari/minggu`} />
        <Row icon="bell" label="Jam pengingat ngaji">
          <input
            type="time"
            value={s.ngajiTime}
            onChange={(e) => {
              s.set({ ngajiTime: e.target.value })
              syncReminderPrefs()
            }}
            className="rounded-xl bg-soft px-2 py-1.5 text-[15px] font-semibold"
            aria-label="Jam pengingat ngaji"
          />
        </Row>
        <Row icon="pin" label="Lokasi">
          <button onClick={() => setPickLoc(true)} className="text-[15px] font-semibold text-green">
            {s.place.name}
          </button>
        </Row>
        <NotifRow />
      </div>

      <SectionLabel>Tampilan</SectionLabel>
      <div className="card divide-y divide-line">
        <div className="p-4">
          <div className="mb-2 text-[15px] font-semibold">Tema</div>
          <Segmented
            value={s.theme}
            onChange={(v) => s.set({ theme: v })}
            options={[
              { value: 'system', label: 'Otomatis' },
              { value: 'light', label: 'Terang' },
              { value: 'dark', label: 'Gelap' },
            ]}
          />
        </div>
        <div className="p-4">
          <div className="mb-2 text-[15px] font-semibold">Gaya mushaf</div>
          <Segmented
            value={s.mushafStyle}
            onChange={(v) => s.set({ mushafStyle: v })}
            options={[
              { value: 'indonesia', label: 'Indonesia' },
              { value: 'madinah', label: 'Madinah' },
            ]}
          />
        </div>
        <Row icon="list" label="Tampilkan latin">
          <Toggle on={s.latinOn} onChange={(v) => s.set({ latinOn: v })} label="Tampilkan latin" />
        </Row>
        <Row icon="eye" label="Sembunyikan nominal">
          <Toggle on={s.hideAmounts} onChange={(v) => s.set({ hideAmounts: v })} label="Sembunyikan nominal" />
        </Row>
      </div>

      <SectionLabel>Lainnya</SectionLabel>
      <div className="card divide-y divide-line">
        <RowLink to="/rujukan" icon="book" label="Rujukan & sumber" />
        <button onClick={() => setCoffee(true)} className="flex w-full items-center gap-3 px-4 py-3.5 text-left">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-cream text-gold-dark">
            <Icon name="cup" size={19} />
          </span>
          <span className="flex-1 text-[15px] font-semibold">Traktir kopi</span>
          <Icon name="chevron" className="text-faint" />
        </button>
        <button onClick={signOut} className="flex w-full items-center gap-3 px-4 py-3.5 text-left text-danger">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FBE9E6]">
            <Icon name="logout" size={19} />
          </span>
          <span className="flex-1 text-[15px] font-semibold">Keluar</span>
        </button>
      </div>

      {DEMO && profile && (
        <div className="card flex flex-col gap-2 border-2 border-dashed border-gold p-4">
          <div className="text-[13px] font-bold text-gold-dark">MODE COBA (belum tersambung Supabase)</div>
          <div className="text-[13px] text-muted">Lihat aplikasi sebagai peran lain:</div>
          <Segmented
            value={profile.role}
            onChange={(r) => setDemoRole(r)}
            options={[
              { value: 'user', label: 'User' },
              { value: 'ustadz', label: 'Ustadz' },
              { value: 'admin', label: 'Admin' },
            ]}
          />
        </div>
      )}
      <div className="text-center text-[12px] text-faint">Adwam · أدومها وإن قل</div>

      <LocationPicker open={pickLoc} onClose={() => (setPickLoc(false), syncReminderPrefs())} />
      <CoffeeSheet open={coffee} onClose={() => setCoffee(false)} />
    </Screen>
  )
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div className="card p-3 text-center">
      <div className="text-[24px] font-extrabold tabular-nums">{value.toLocaleString('id-ID')}</div>
      <div className="text-[11px] font-semibold text-muted">{label}</div>
    </div>
  )
}

function Row({ icon, label, children }: { icon: IconName; label: string; children: ReactNode }) {
  return (
    <div className="flex items-center gap-3 px-4 py-3">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-mint-2 text-green">
        <Icon name={icon} size={19} />
      </span>
      <span className="flex-1 text-[15px] font-semibold">{label}</span>
      {children}
    </div>
  )
}

function RowLink({ to, icon, label, value }: { to: string; icon: IconName; label: string; value?: string }) {
  return (
    <Link to={to} className="flex items-center gap-3 px-4 py-3.5">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-mint-2 text-green">
        <Icon name={icon} size={19} />
      </span>
      <span className="flex-1 text-[15px] font-semibold">{label}</span>
      {value && <span className="text-[13px] text-muted">{value}</span>}
      <Icon name="chevron" className="text-faint" />
    </Link>
  )
}

function NotifRow() {
  const [state, setState] = useState(typeof Notification !== 'undefined' ? Notification.permission : 'default')
  return (
    <Row icon="bell" label="Notifikasi">
      {state === 'granted' ? (
        <span className="text-[14px] font-semibold text-green">Aktif</span>
      ) : (
        <button
          onClick={async () => {
            if (isIOS() && !isStandalone()) {
              toast('Di iPhone: Bagikan → Tambahkan ke Layar Utama dulu')
              return
            }
            const r = await enablePush()
            setState(typeof Notification !== 'undefined' ? Notification.permission : 'default')
            toast(r === 'ok' ? 'Notifikasi aktif' : r === 'denied' ? 'Izin notifikasi ditolak' : r === 'no-server' ? 'Izin diberikan. Pengingat dari server aktif setelah Supabase tersambung.' : 'Browser ini belum mendukung notifikasi')
          }}
          className="h-9 rounded-full bg-green px-4 text-[14px] font-bold text-white"
        >
          Aktifkan
        </button>
      )}
    </Row>
  )
}

function CoffeeSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const cfg = useAppConfig()
  return (
    <Sheet open={open} onClose={onClose} label="Traktir kopi">
      <div className="flex flex-col gap-3 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-cream text-gold-dark">
          <Icon name="cup" size={32} />
        </div>
        <div className="text-[12px] font-bold tracking-[0.06em] text-green">TRAKTIR KOPI</div>
        <div className="text-[22px] font-extrabold tracking-[-0.02em]">Dukung pengembangan Adwam</div>
        <div className="text-[14px] text-muted">Aplikasi ini gratis. Kalau bermanfaat, boleh traktir kopi untuk pengembangnya. Pembayaran lewat halaman dukungan pihak luar{cfg.coffee_label ? ` (${cfg.coffee_label})` : ''}. Bukan sedekah, bukan zakat.</div>
        {cfg.coffee_url ? (
          <a href={cfg.coffee_url} target="_blank" rel="noopener noreferrer" className="flex h-14 items-center justify-center gap-2 rounded-2xl bg-green text-[16px] font-bold text-white">
            Lanjut traktir <Icon name="link" size={18} />
          </a>
        ) : (
          <div className="rounded-2xl bg-soft p-4 text-[14px] text-muted">Link dukungan belum diatur admin.</div>
        )}
      </div>
    </Sheet>
  )
}

/* -------- learning target planner -------- */
export function TargetPlanner() {
  const s = useSettings()
  const { lessons, done } = useLessons()
  const remaining = (lessons ?? []).filter((l) => !done.has(l.id))
  const minutesLeft = remaining.reduce((a, l) => a + l.data!.minutes, 0)
  const perWeek = s.dailyMinutes * s.daysPerWeek
  const weeks = perWeek ? Math.ceil(minutesLeft / perWeek) : Infinity
  const finish = new Date()
  finish.setDate(finish.getDate() + weeks * 7)
  const ramadhan = nextRamadhan()
  const before = finish <= ramadhan
  return (
    <Screen title="Target belajar" subtitle="Sedikit tapi rutin" back>
      <div className="card flex flex-col gap-4 p-5">
        <div>
          <div className="mb-2 flex justify-between text-[15px] font-semibold">
            Menit per hari <span className="text-green">{s.dailyMinutes} menit</span>
          </div>
          <Segmented value={s.dailyMinutes} onChange={(v) => s.set({ dailyMinutes: v })} options={[5, 10, 15, 20].map((v) => ({ value: v, label: String(v) }))} />
        </div>
        <div>
          <div className="mb-2 flex justify-between text-[15px] font-semibold">
            Hari per minggu <span className="text-green">{s.daysPerWeek} hari</span>
          </div>
          <input type="range" min={1} max={7} value={s.daysPerWeek} onChange={(e) => s.set({ daysPerWeek: Number(e.target.value) })} className="w-full accent-[#0E5E4A]" aria-label="Hari per minggu" />
        </div>
      </div>
      <div className={`card p-5 ${before ? 'bg-mint' : ''}`}>
        <div className="text-[13px] font-bold tracking-[0.06em] text-muted uppercase">Perkiraan</div>
        <div className="mt-1 text-[22px] font-extrabold">
          {remaining.length === 0 ? 'Semua pelajaran selesai' : `Selesai semua tahap sekitar ${finish.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })}`}
        </div>
        <div className="mt-1 text-[14px] text-muted">
          {remaining.length} pelajaran tersisa (~{minutesLeft} menit). Ramadhan berikutnya ~{ramadhan.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}: {before ? 'insyaAllah selesai sebelum Ramadhan.' : 'tambah menit atau hari kalau ingin selesai sebelum Ramadhan.'}
        </div>
      </div>
    </Screen>
  )
}

export function Rujukan() {
  const refs = useContent('reference')
  return (
    <Screen title="Rujukan" subtitle="Kitab dan sumber yang dipakai di Adwam" back>
      <div className="card p-4 text-[14px] leading-relaxed">
        Semua konten agama di Adwam mengikuti sunnah dengan pemahaman salafush shalih, berdalil shahih, dan diperiksa ustadz sebelum tampil. Setiap ayat dan hadits mencantumkan sumber dan derajatnya. Hadits dhaif dan palsu tidak dipakai.
      </div>
      {refs?.map((r) => (
        <div key={r.id} className="card p-4">
          <div className="text-[15px] font-bold">{r.title}</div>
          <div className="text-[13px] text-muted">{r.body}</div>
        </div>
      ))}
      <div className="card flex flex-col gap-2 p-4 text-[13px] text-muted">
        <div className="font-bold text-ink">Data</div>
        <div>Teks Quran: Tanzil Project (tanzil.net) lewat alquran.cloud. Terjemahan: Kementerian Agama RI. Audio: Syaikh Mishary Rasyid Al-Afasy (everyayah/islamic.network). Jadwal sholat: dihitung dengan pustaka adhan, parameter Kemenag.</div>
        <SourceChips sources={[{ label: 'alquran.cloud', url: 'https://alquran.cloud' }, { label: 'tanzil.net', url: 'https://tanzil.net' }]} />
      </div>
    </Screen>
  )
}
