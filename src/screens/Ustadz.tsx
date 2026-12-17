import { useEffect, useMemo, useState } from 'react'
import { Navigate } from 'react-router'
import { Icon } from '../components/Icon'
import { Empty, Screen, Segmented, Sheet, SourceChips, toast } from '../components/ui'
import type { ContentItem, ContentKind, ContentStatus, Source } from '../content/types'
import { refreshContent } from '../lib/content'
import { approve, listForReview, saveDraft, sendBack, setStatus } from '../lib/review'
import { useAppConfig, saveAppConfig } from '../lib/config'
import { DEMO, supabase } from '../lib/supabase'
import { useAuth, type Profile, type Role } from '../state/auth'

const KIND_LABEL: Record<ContentKind, string> = {
  hadith: 'Hadits',
  ayat: 'Ayat',
  dzikir: 'Dzikir',
  sunnah: 'Sholat sunnah',
  tajwid: 'Tajwid',
  tafsir: 'Tafsir',
  lesson: 'Pelajaran',
  reference: 'Rujukan',
}

const STATUS_LABEL: Record<ContentStatus, string> = { draft: 'Perlu review', reviewed: 'Direview', published: 'Terbit' }

export function Ustadz() {
  const { profile } = useAuth()
  const [items, setItems] = useState<ContentItem[] | null>(null)
  const [tab, setTab] = useState<ContentStatus>('draft')
  const [open, setOpen] = useState<ContentItem | null>(null)
  const [kind, setKind] = useState<ContentKind | 'all'>('all')
  const load = () =>
    listForReview()
      .then(setItems)
      .catch((e) => toast(e.message))
  useEffect(() => {
    load()
  }, [])
  const list = useMemo(() => (items ?? []).filter((i) => i.status === tab && (kind === 'all' || i.kind === kind)), [items, tab, kind])
  const counts = useMemo(() => {
    const c: Record<ContentStatus, number> = { draft: 0, reviewed: 0, published: 0 }
    items?.forEach((i) => c[i.status]++)
    return c
  }, [items])

  if (!profile || (profile.role !== 'ustadz' && profile.role !== 'admin')) return <Navigate to="/profil" replace />

  return (
    <Screen title="Review konten" subtitle="Tidak ada konten agama yang tampil sebelum disetujui ustadz" back="/profil">
      <Segmented
        value={tab}
        onChange={setTab}
        options={(['draft', 'reviewed', 'published'] as ContentStatus[]).map((s) => ({ value: s, label: `${STATUS_LABEL[s]} ${counts[s]}` }))}
      />
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
        {(['all', ...Object.keys(KIND_LABEL)] as (ContentKind | 'all')[]).map((k) => (
          <button key={k} onClick={() => setKind(k)} className={`h-9 shrink-0 rounded-full border px-3.5 text-[13px] font-bold ${kind === k ? 'border-emerald bg-mint text-emerald-dark' : 'border-line bg-surface'}`}>
            {k === 'all' ? 'Semua' : KIND_LABEL[k]}
          </button>
        ))}
      </div>
      {items === null ? (
        <div className="card h-40 animate-pulse" />
      ) : list.length === 0 ? (
        <Empty>Tidak ada item di sini.</Empty>
      ) : (
        <div className="card divide-y divide-line">
          {list.map((it) => (
            <button key={it.id} onClick={() => setOpen(it)} className="flex w-full items-center gap-3 px-4 py-3 text-left">
              <span className="rounded-lg bg-soft px-2 py-1 text-[11px] font-bold text-muted">{KIND_LABEL[it.kind]}</span>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[15px] font-bold">{it.title}</div>
                <div className="truncate text-[12px] text-muted">{it.sources.map((s) => s.label).join(' · ') || 'TANPA SUMBER'}</div>
                {it.review_note && <div className="truncate text-[12px] text-gold-dark">Catatan: {it.review_note}</div>}
              </div>
              <Icon name="chevron" className="text-faint" />
            </button>
          ))}
        </div>
      )}
      <ReviewSheet
        item={open}
        onClose={() => setOpen(null)}
        onChanged={async () => {
          setOpen(null)
          await load()
          await refreshContent().catch(() => {})
        }}
      />
    </Screen>
  )
}

function ReviewSheet({ item, onClose, onChanged }: { item: ContentItem | null; onClose: () => void; onChanged: () => void }) {
  const { profile } = useAuth()
  const [note, setNote] = useState('')
  const [edit, setEdit] = useState<ContentItem | null>(null)
  useEffect(() => {
    setNote(item?.review_note ?? '')
    setEdit(null)
  }, [item])
  if (!item) return null
  const isUstadz = profile?.role === 'ustadz' || (DEMO && profile?.role === 'admin')
  const isAdmin = profile?.role === 'admin'
  const run = async (fn: () => Promise<unknown>, msg: string) => {
    try {
      await fn()
      toast(msg)
      onChanged()
    } catch (e) {
      toast((e as Error).message)
    }
  }
  const data = item.data as Record<string, unknown> | undefined

  return (
    <Sheet open={!!item} onClose={onClose} label={`Review ${item.title}`}>
      {edit ? (
        <Editor item={edit} onChange={setEdit} onCancel={() => setEdit(null)} onSave={() => run(() => saveDraft(edit), 'Draf disimpan, perlu review ulang')} />
      ) : (
        <div className="flex flex-col gap-3">
          <div className="text-[12px] font-bold tracking-[0.06em] text-muted uppercase">
            {KIND_LABEL[item.kind]} · {STATUS_LABEL[item.status]} · {item.id}
          </div>
          <div className="text-[22px] font-extrabold">{item.title}</div>
          {item.arabic && <div className="ar text-right text-[26px]">{item.arabic}</div>}
          {item.latin && <div className="text-[14px] text-green italic">{item.latin}</div>}
          {item.translation && <div className="text-[15px] leading-relaxed">{item.translation}</div>}
          {item.body && <div className="text-[14px] leading-relaxed text-muted">{item.body}</div>}
          {data && item.kind === 'lesson' && <LessonPreview data={data} />}
          {data && item.kind !== 'lesson' && (
            <pre className="overflow-x-auto rounded-2xl bg-soft p-3 text-[12px]">{JSON.stringify(data, null, 1)}</pre>
          )}
          <div className="text-[13px] font-bold">Sumber dan derajat</div>
          {item.sources.length ? <SourceChips sources={item.sources} /> : <div className="text-[13px] font-bold text-danger">Belum ada sumber. Tidak bisa disetujui.</div>}
          {item.reviewer_name && (
            <div className="text-[12px] text-muted">
              Direview oleh {item.reviewer_name}
              {item.reviewed_at && `, ${new Date(item.reviewed_at).toLocaleString('id-ID')}`}
            </div>
          )}
          <textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Catatan untuk tim (koreksi teks, nomor hadits, derajat…)" rows={3} className="rounded-2xl bg-soft p-3 text-[14px] outline-none" aria-label="Catatan review" />
          <div className="grid grid-cols-2 gap-2">
            {isUstadz && item.status === 'draft' && (
              <>
                <button disabled={!item.sources.length} onClick={() => run(() => approve(item.id, { id: profile!.id, name: profile!.name }, note), 'Disetujui')} className="h-12 rounded-2xl bg-green text-[15px] font-bold text-white disabled:opacity-40">
                  Setujui
                </button>
                <button disabled={!note.trim()} onClick={() => run(() => sendBack(item.id, note), 'Dikembalikan dengan catatan')} className="h-12 rounded-2xl bg-[#FBEFD9] text-[15px] font-bold text-[#8A5A00] disabled:opacity-40">
                  Kembalikan
                </button>
              </>
            )}
            {isUstadz && item.status !== 'draft' && (
              <button onClick={() => run(() => sendBack(item.id, note || 'Ditarik ustadz untuk diperiksa ulang'), 'Ditarik ke draf')} className="h-12 rounded-2xl bg-[#FBEFD9] text-[15px] font-bold text-[#8A5A00]">
                Tarik ke draf
              </button>
            )}
            {isAdmin && item.status === 'reviewed' && (
              <button onClick={() => run(() => setStatus(item.id, 'published'), 'Diterbitkan')} className="h-12 rounded-2xl bg-emerald text-[15px] font-bold text-white">
                Terbitkan
              </button>
            )}
            {isAdmin && item.status === 'published' && (
              <button onClick={() => run(() => setStatus(item.id, 'reviewed'), 'Disembunyikan dari aplikasi')} className="h-12 rounded-2xl bg-soft text-[15px] font-bold">
                Sembunyikan
              </button>
            )}
            {isAdmin && (
              <button onClick={() => setEdit(structuredClone(item))} className="h-12 rounded-2xl bg-soft text-[15px] font-bold">
                Ubah teks
              </button>
            )}
          </div>
          {item.status === 'draft' && <div className="text-[12px] text-faint">Setelah disetujui ustadz, admin bisa menerbitkannya. Mengubah teks membuat item kembali ke draf.</div>}
        </div>
      )}
    </Sheet>
  )
}

function LessonPreview({ data }: { data: Record<string, unknown> }) {
  const units = (data.units as { ar: string; latin: string }[]) ?? []
  return (
    <div className="flex flex-col gap-2">
      {data.tip ? <div className="rounded-2xl bg-mint p-3 text-[13px]">{String(data.tip)}</div> : null}
      <div className="grid grid-cols-4 gap-2">
        {units.map((u, i) => (
          <div key={i} className="rounded-2xl bg-soft p-2 text-center">
            <div className="ar text-[28px] leading-tight">{u.ar}</div>
            <div className="text-[12px] font-semibold text-muted">{u.latin}</div>
          </div>
        ))}
      </div>
      {data.surah ? <div className="text-[13px] text-muted">Latihan surat no. {String((data.surah as { number: number }).number)}</div> : null}
    </div>
  )
}

function Editor({ item, onChange, onCancel, onSave }: { item: ContentItem; onChange: (i: ContentItem) => void; onCancel: () => void; onSave: () => void }) {
  const field = (k: 'title' | 'arabic' | 'latin' | 'translation' | 'body', label: string, rows = 2, ar = false) => (
    <label className="flex flex-col gap-1">
      <span className="text-[12px] font-bold text-muted">{label}</span>
      <textarea value={item[k] ?? ''} rows={rows} dir={ar ? 'rtl' : undefined} onChange={(e) => onChange({ ...item, [k]: e.target.value })} className={`rounded-2xl bg-soft p-3 text-[14px] outline-none ${ar ? 'ar text-[22px]' : ''}`} />
    </label>
  )
  const srcText = item.sources.map((s) => [s.label, s.grade ?? '', s.url ?? ''].join(' | ')).join('\n')
  return (
    <div className="flex flex-col gap-3">
      <div className="text-[20px] font-extrabold">Ubah teks</div>
      {field('title', 'Judul', 1)}
      {field('arabic', 'Teks Arab', 3, true)}
      {field('latin', 'Latin')}
      {field('translation', 'Terjemahan', 3)}
      {field('body', 'Keterangan', 3)}
      <label className="flex flex-col gap-1">
        <span className="text-[12px] font-bold text-muted">Sumber (satu per baris: nama | derajat | URL)</span>
        <textarea
          defaultValue={srcText}
          rows={4}
          onChange={(e) =>
            onChange({
              ...item,
              sources: e.target.value
                .split('\n')
                .map((l) => l.split('|').map((x) => x.trim()))
                .filter((p) => p[0])
                .map(([label, grade, url]) => ({ label, ...(grade ? { grade } : {}), ...(url ? { url } : {}) }) as Source),
            })
          }
          className="rounded-2xl bg-soft p-3 text-[13px] outline-none"
        />
      </label>
      <div className="grid grid-cols-2 gap-2">
        <button onClick={onCancel} className="h-12 rounded-2xl bg-soft text-[15px] font-bold">
          Batal
        </button>
        <button onClick={onSave} className="h-12 rounded-2xl bg-green text-[15px] font-bold text-white">
          Simpan sebagai draf
        </button>
      </div>
    </div>
  )
}

/* ---------------- admin ---------------- */
export function Admin() {
  const { profile } = useAuth()
  const cfg = useAppConfig()
  const [url, setUrl] = useState('')
  const [label, setLabel] = useState('')
  const [users, setUsers] = useState<Profile[] | null>(null)
  const [q, setQ] = useState('')
  useEffect(() => {
    setUrl(cfg.coffee_url ?? '')
    setLabel(cfg.coffee_label ?? '')
  }, [cfg])
  useEffect(() => {
    if (!supabase) return
    supabase
      .from('profiles')
      .select('id, name, avatar_url, role')
      .order('role')
      .limit(200)
      .then(({ data }) => setUsers((data as Profile[]) ?? []))
  }, [])
  if (profile?.role !== 'admin') return <Navigate to="/profil" replace />
  const setRole = async (id: string, role: Role) => {
    const { error } = await supabase!.from('profiles').update({ role }).eq('id', id)
    if (error) return toast(error.message)
    setUsers((u) => u?.map((x) => (x.id === id ? { ...x, role } : x)) ?? null)
    toast('Peran diperbarui')
  }
  return (
    <Screen title="Admin" back="/profil">
      <div className="card flex flex-col gap-3 p-5">
        <div className="text-[17px] font-bold">Tombol Traktir kopi</div>
        <label className="flex flex-col gap-1">
          <span className="text-[12px] font-bold text-muted">URL (Saweria / Trakteer)</span>
          <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://saweria.co/…" className="h-11 rounded-2xl bg-soft px-3 text-[14px] outline-none" />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-[12px] font-bold text-muted">Nama layanan (opsional)</span>
          <input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Saweria" className="h-11 rounded-2xl bg-soft px-3 text-[14px] outline-none" />
        </label>
        <button
          onClick={async () => {
            if (url && !/^https:\/\//.test(url)) return toast('URL harus diawali https://')
            try {
              await saveAppConfig('coffee_url', url)
              await saveAppConfig('coffee_label', label)
              toast('Tersimpan')
            } catch (e) {
              toast((e as Error).message)
            }
          }}
          className="h-12 rounded-2xl bg-green text-[15px] font-bold text-white"
        >
          Simpan
        </button>
      </div>
      <div className="card flex flex-col gap-3 p-5">
        <div className="text-[17px] font-bold">Peran pengguna</div>
        {DEMO ? (
          <div className="text-[14px] text-muted">Tersedia setelah Supabase tersambung.</div>
        ) : (
          <>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari nama" className="h-11 rounded-2xl bg-soft px-3 text-[14px] outline-none" />
            {users
              ?.filter((u) => u.name?.toLowerCase().includes(q.toLowerCase()))
              .map((u) => (
                <div key={u.id} className="flex items-center gap-2">
                  <span className="flex-1 truncate text-[14px] font-semibold">{u.name}</span>
                  <select value={u.role} onChange={(e) => setRole(u.id, e.target.value as Role)} className="h-9 rounded-xl bg-soft px-2 text-[13px]" aria-label={`Peran ${u.name}`}>
                    <option value="user">User</option>
                    <option value="ustadz">Ustadz</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
              ))}
          </>
        )}
      </div>
    </Screen>
  )
}
