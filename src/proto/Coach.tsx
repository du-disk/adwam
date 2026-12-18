import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { useSettings } from '../state/settings'

/**
 * First-run coachmarks. Each tour starts by itself the first time all of its
 * first target is on screen (elements carry data-coach="..."), and is only shown once.
 */
interface Step {
  target: string
  title: string
  text: string
}

const TOURS: Record<string, Step[]> = {
  home: [
    { target: 'today', title: 'Target hari ini', text: 'Lingkaran ini menunjukkan progres ibadahmu hari ini. Ketuk salah satu baris untuk melihat dan mencatatnya.' },
    { target: 'nav', title: 'Menu utama', text: 'Ketuk untuk pindah halaman. Tahan sebentar untuk pintasan, atau geser jari di sepanjang bar untuk berpindah cepat.' },
    { target: 'fab', title: 'Menu cepat', text: 'Catat sedekah, setoran kurban, dzikir, dan arah kiblat dari halaman mana saja.' },
    { target: 'profile', title: 'Profil kamu', text: 'Lingkaran emas = sholat hari ini, angka di bawah = hari istiqamah. Ketuk untuk melihat pencapaian dan mengatur lokasi, pengingat adzan, qari, serta tampilan.' },
  ],
  mushaf: [
    { target: 'book', title: 'Baca seperti mushaf', text: 'Geser ke kanan untuk halaman berikutnya dan ke kiri untuk sebelumnya. Ketuk ayat untuk memutar, menyimpan, atau membaca tafsirnya.' },
    { target: 'pager', title: 'Pindah halaman', text: 'Tombol panah juga membalik halaman. Garis di tengah menunjukkan posisimu di surat ini.' },
    { target: 'tools', title: 'Pengaturan baca', text: 'Ubah tampilan bacaan dan pilih qari di sini.' },
  ],
}

const FONT = `-apple-system, BlinkMacSystemFont, 'SF Pro Text', Inter, system-ui, sans-serif`

interface Box {
  x: number
  y: number
  w: number
  h: number
}

export function Coach() {
  const wrap = useRef<HTMLDivElement>(null)
  const seen = useSettings((s) => s.coachSeen)
  const [tour, setTour] = useState<string | null>(null)
  const [idx, setIdx] = useState(0)
  const [box, setBox] = useState<Box | null>(null)
  const [frameH, setFrameH] = useState(844)

  const root = () => wrap.current?.parentElement ?? null
  const measure = (name: string): Box | null => {
    const r = root()
    if (!r) return null
    const el = r.querySelector<HTMLElement>(`[data-coach="${name}"]`)
    if (!el) return null
    const rr = r.getBoundingClientRect(), er = el.getBoundingClientRect()
    const k = rr.width / (r.offsetWidth || 390)
    const b = { x: (er.left - rr.left) / k, y: (er.top - rr.top) / k, w: er.width / k, h: er.height / k }
    const H = rr.height / k
    // must be really on screen (not scrolled away, not inside a closed sheet)
    if (b.w < 8 || b.h < 8 || b.y < 0 || b.y + Math.min(b.h, 120) > H || b.x < -4 || b.x + b.w > (r.offsetWidth || 390) + 4) return null
    setFrameH(H)
    return b
  }

  const finish = () => {
    if (tour) useSettings.setState((s) => ({ coachSeen: { ...(s.coachSeen ?? {}), [tour]: true } }))
    setTour(null)
    setBox(null)
  }

  // look for a tour to start
  useEffect(() => {
    if (tour) return
    let ready: string | null = null, since = 0
    const t = setInterval(() => {
      const name = Object.keys(TOURS).find((n) => !seen?.[n] && measure(TOURS[n][0].target))
      if (!name) { ready = null; return }
      if (ready !== name) { ready = name; since = Date.now(); return }
      // wait until the screen has settled for a moment
      if (Date.now() - since > 1200) { setIdx(0); setTour(name) }
    }, 400)
    return () => clearInterval(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tour, seen])

  // follow the current step's target
  useEffect(() => {
    if (!tour) return
    const steps = TOURS[tour]
    let i = idx
    while (i < steps.length && !measure(steps[i].target)) i++
    if (i >= steps.length) { finish(); return }
    if (i !== idx) { setIdx(i); return }
    const upd = () => { const b = measure(steps[i].target); if (b) setBox(b) }
    upd()
    const t = setInterval(upd, 300)
    return () => clearInterval(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tour, idx])

  const steps = tour ? TOURS[tour] : []
  const step = steps[idx]
  const last = idx >= steps.length - 1
  const pad = 8
  const hole = box && { x: box.x - pad, y: box.y - pad, w: box.w + pad * 2, h: box.h + pad * 2 }
  const CARD = 200
  // below the target, else above it, else (a tall target like the mushaf page) over its lower part
  const below = hole ? hole.y + hole.h + 14 + CARD < frameH : true
  const above = hole ? hole.y - 14 - CARD > 16 : false
  const cardTop = !hole ? 0 : below ? hole.y + hole.h + 14 : above ? hole.y - 14 - CARD : frameH - CARD - 40
  return (
    <div ref={wrap} style={{ position: 'absolute', inset: 0, zIndex: 80, pointerEvents: tour ? 'auto' : 'none', fontFamily: FONT }}>
      <AnimatePresence>
        {tour && hole && step && (
          <motion.div key="coach" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }} style={{ position: 'absolute', inset: 0 }} onClick={(e) => e.stopPropagation()}>
            <motion.div
              aria-hidden="true"
              animate={{ left: hole.x, top: hole.y, width: hole.w, height: hole.h }}
              transition={{ type: 'spring', stiffness: 260, damping: 30 }}
              style={{ position: 'absolute', borderRadius: 22, boxShadow: '0 0 0 2000px rgba(10,20,16,.62), 0 0 0 2px rgba(255,255,255,.85)' }}
            />
            <motion.div
              key={tour + idx}
              role="dialog"
              aria-label={step.title}
              initial={{ opacity: 0, y: below ? 10 : -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 28 }}
              style={{ position: 'absolute', left: 16, right: 16, top: cardTop, borderRadius: 22, background: '#FFFFFF', padding: '16px 16px 12px', boxShadow: '0 16px 40px rgba(0,0,0,.25)', color: '#101814' }}
            >
              <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '.06em', color: '#2F6F5A' }}>PANDUAN · {idx + 1}/{steps.length}</div>
              <div style={{ fontSize: 18, fontWeight: 800, letterSpacing: '-.01em', marginTop: 4 }}>{step.title}</div>
              <div style={{ fontSize: 14, lineHeight: 1.5, color: '#3B4640', marginTop: 4 }}>{step.text}</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 12 }}>
                <div style={{ display: 'flex', gap: 5, flex: 1 }}>
                  {steps.map((_, i) => (
                    <span key={i} style={{ width: i === idx ? 16 : 6, height: 6, borderRadius: 3, background: i === idx ? '#2F6F5A' : '#D5DDD8', transition: 'width .3s' }} />
                  ))}
                </div>
                {!last && (
                  <button onClick={finish} style={{ height: 40, padding: '0 12px', border: 0, background: 'transparent', color: '#5B6660', fontSize: 14, fontWeight: 700 }}>
                    Lewati
                  </button>
                )}
                <button
                  onClick={() => (last ? finish() : setIdx(idx + 1))}
                  style={{ height: 40, padding: '0 18px', borderRadius: 14, border: 0, background: '#2F6F5A', color: '#FFFFFF', fontSize: 14, fontWeight: 800 }}
                >
                  {last ? 'Mengerti' : 'Lanjut'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
