import { AnimatePresence, motion } from 'motion/react'
import { useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { Icon, type IconName } from './Icon'
import { vibrate } from './ui'

const TABS: { path: string; label: string; icon: IconName; hold: { label: string; to: string; icon: IconName }[] }[] = [
  {
    path: '/',
    label: 'Beranda',
    icon: 'home',
    hold: [
      { label: 'Profil', to: '/profil', icon: 'target' },
      { label: 'Catatan sedekah', to: '/catatan?tab=sedekah', icon: 'coin' },
      { label: 'Tabungan kurban', to: '/catatan?tab=kurban', icon: 'box' },
    ],
  },
  {
    path: '/belajar',
    label: 'Belajar',
    icon: 'belajar',
    hold: [
      { label: 'Lanjut pelajaran', to: '/belajar/lanjut', icon: 'play' },
      { label: 'Target belajar', to: '/profil/target', icon: 'target' },
    ],
  },
  {
    path: '/quran',
    label: 'Quran',
    icon: 'quran',
    hold: [
      { label: 'Lanjut membaca', to: '/quran/lanjut', icon: 'bookmark' },
      { label: 'Hukum tajwid', to: '/quran/tajwid', icon: 'list' },
    ],
  },
  {
    path: '/sholat',
    label: 'Sholat',
    icon: 'sholat',
    hold: [
      { label: 'Arah kiblat', to: '/sholat/kiblat', icon: 'compass' },
      { label: "Dzikir ba'da sholat", to: '/sholat/dzikir', icon: 'ring' },
      { label: 'Dzikir pagi petang', to: '/sholat/pagi-petang', icon: 'subuh' },
    ],
  },
]

const FAB: { label: string; to: string; icon: IconName; bg: string }[] = [
  { label: 'Catat sedekah', to: '/catatan?tab=sedekah&add=1', icon: 'coin', bg: '#2F6F5A' },
  { label: 'Setoran kurban', to: '/catatan?tab=kurban&add=1', icon: 'box', bg: '#A88B55' },
  { label: 'Dzikir', to: '/sholat/dzikir', icon: 'ring', bg: '#5E8C78' },
  { label: 'Arah kiblat', to: '/sholat/kiblat', icon: 'compass', bg: '#4A5A66' },
]

function activeIndex(pathname: string) {
  if (pathname.startsWith('/belajar')) return 1
  if (pathname.startsWith('/quran')) return 2
  if (pathname.startsWith('/sholat')) return 3
  return 0
}

export function TabBar() {
  const loc = useLocation()
  const nav = useNavigate()
  const active = activeIndex(loc.pathname)
  const [scrub, setScrub] = useState<number | null>(null)
  const [hold, setHold] = useState<number | null>(null)
  const [fab, setFab] = useState(false)
  const navRef = useRef<HTMLElement>(null)
  const holdTimer = useRef<number | undefined>(undefined)
  const moved = useRef(false)

  const idxAt = (x: number) => {
    const r = navRef.current!.getBoundingClientRect()
    return Math.max(0, Math.min(TABS.length - 1, Math.floor(((x - r.left) / r.width) * TABS.length)))
  }
  const go = (to: string) => {
    setHold(null)
    setFab(false)
    nav(to)
  }

  const shown = scrub ?? active

  return (
    <>
      <AnimatePresence>
        {(fab || hold !== null) && (
          <motion.div
            className="fixed inset-0 z-40 bg-[rgb(243_243_239/0.55)] backdrop-blur-[6px] dark:bg-[rgb(10_14_12/0.6)]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => {
              setFab(false)
              setHold(null)
            }}
          />
        )}
      </AnimatePresence>

      {/* quick actions from the + button */}
      <div className="pointer-events-none fixed right-4 bottom-[calc(100px+env(safe-area-inset-bottom))] z-50 flex flex-col items-end gap-2.5">
        <AnimatePresence>
          {fab &&
            FAB.map((f, i) => (
              <motion.button
                key={f.label}
                className="glass pointer-events-auto flex h-[52px] items-center gap-2.5 rounded-full pr-[18px] pl-[7px] text-[15px] font-bold"
                initial={{ opacity: 0, y: 18, scale: 0.8 }}
                animate={{ opacity: 1, y: 0, scale: 1, transition: { delay: (FAB.length - i) * 0.04, type: 'spring', stiffness: 420, damping: 22 } }}
                exit={{ opacity: 0, y: 18, scale: 0.8, transition: { duration: 0.15 } }}
                style={{ transformOrigin: 'right center' }}
                onClick={() => go(f.to)}
              >
                <span className="flex h-[38px] w-[38px] items-center justify-center rounded-full text-white" style={{ background: f.bg }}>
                  <Icon name={f.icon} size={18} />
                </span>
                {f.label}
              </motion.button>
            ))}
        </AnimatePresence>
      </div>

      {/* long-press menu */}
      <AnimatePresence>
        {hold !== null && (
          <motion.div
            className="glass fixed bottom-[calc(100px+env(safe-area-inset-bottom))] z-50 w-[230px] rounded-3xl p-1.5"
            style={{ left: `max(16px, min(calc(100vw - 246px), calc(${(hold + 0.5) * 25}% - 115px)))`, transformOrigin: 'center 110%' }}
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.6 }}
            transition={{ type: 'spring', stiffness: 420, damping: 26 }}
          >
            <div className="px-3 pt-2 pb-1.5 text-[12px] font-bold tracking-[0.06em] text-muted uppercase">{TABS[hold].label}</div>
            {TABS[hold].hold.map((h) => (
              <button key={h.label} onClick={() => go(h.to)} className="flex h-12 w-full items-center gap-3 rounded-2xl px-3 text-left text-[15px] font-semibold hover:bg-black/5">
                <Icon name={h.icon} size={20} className="text-emerald" />
                {h.label}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="fixed inset-x-4 bottom-[calc(22px+env(safe-area-inset-bottom))] z-50 mx-auto flex max-w-[520px] items-center justify-center gap-2.5">
        <nav
          ref={navRef}
          aria-label="Navigasi utama"
          className="glass flex h-16 flex-1 touch-none gap-0.5 rounded-[32px] p-1 select-none"
          onPointerDown={(e) => {
            moved.current = false
            const i = idxAt(e.clientX)
            holdTimer.current = window.setTimeout(() => {
              vibrate(12)
              setHold(i)
              setScrub(null)
            }, 480)
          }}
          onPointerMove={(e) => {
            if (e.buttons === 0 && e.pointerType === 'mouse') return
            const i = idxAt(e.clientX)
            if (i !== (scrub ?? active)) {
              moved.current = true
              window.clearTimeout(holdTimer.current)
              vibrate(4)
              setScrub(i)
            }
          }}
          onPointerUp={() => {
            window.clearTimeout(holdTimer.current)
            if (scrub !== null && moved.current) nav(TABS[scrub].path)
            setScrub(null)
          }}
          onPointerCancel={() => {
            window.clearTimeout(holdTimer.current)
            setScrub(null)
          }}
        >
          {TABS.map((t, i) => {
            const on = i === shown
            return (
              <button
                key={t.path}
                aria-label={t.label}
                aria-current={i === active ? 'page' : undefined}
                onClick={() => {
                  if (hold !== null || moved.current) return
                  vibrate(5)
                  nav(t.path)
                }}
                onContextMenu={(e) => e.preventDefault()}
                className={`flex min-w-0 items-center justify-center gap-1.5 overflow-hidden rounded-[28px] text-[13px] font-extrabold whitespace-nowrap ${
                  on ? 'bg-emerald/15 text-emerald' : 'text-[#4A5550] dark:text-muted'
                }`}
                style={{ flex: on ? 1.9 : 1, transition: 'flex .55s cubic-bezier(.3,1.3,.4,1), background .35s, color .3s' }}
              >
                <motion.span key={on ? 'on' : 'off'} initial={on ? { y: -5, scale: 1.2 } : false} animate={{ y: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 14 }} className="flex">
                  <Icon name={t.icon} size={24} fillOpacity={on ? 0.22 : undefined} />
                </motion.span>
                <span className="overflow-hidden transition-all duration-500" style={{ maxWidth: on ? 80 : 0, opacity: on ? 1 : 0 }}>
                  {t.label}
                </span>
              </button>
            )
          })}
        </nav>
        <button
          onClick={() => {
            vibrate(8)
            setHold(null)
            setFab((f) => !f)
          }}
          aria-label="Menu cepat"
          aria-expanded={fab}
          className={`glass flex h-16 w-16 shrink-0 items-center justify-center rounded-full ${fab ? '!bg-[#101814] text-white' : 'text-ink'}`}
        >
          <motion.span animate={{ rotate: fab ? 45 : 0 }} transition={{ type: 'spring', stiffness: 400, damping: 15 }} className="flex">
            <Icon name="plus" size={26} strokeWidth={2.4} />
          </motion.span>
        </button>
      </div>
    </>
  )
}
