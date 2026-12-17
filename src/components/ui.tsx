import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { create } from 'zustand'
import type { ContentItem, Source } from '../content/types'
import { DEMO } from '../lib/supabase'
import { Icon } from './Icon'

export function vibrate(ms: number | number[] = 8) {
  if ('vibrate' in navigator) navigator.vibrate?.(ms)
}

/* ---------- toast ---------- */
const useToastStore = create<{ text: string; key: number; show: (t: string) => void }>((set) => ({
  text: '',
  key: 0,
  show: (text) => set((s) => ({ text, key: s.key + 1 })),
}))
export const toast = (t: string) => useToastStore.getState().show(t)

export function ToastHost() {
  const { text, key } = useToastStore()
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    if (!key) return
    setVisible(true)
    const t = setTimeout(() => setVisible(false), 2200)
    return () => clearTimeout(t)
  }, [key])
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key={key}
          role="status"
          initial={{ y: -60, opacity: 0, x: '-50%' }}
          animate={{ y: 0, opacity: 1, x: '-50%' }}
          exit={{ y: -60, opacity: 0, x: '-50%' }}
          transition={{ type: 'spring', stiffness: 420, damping: 28 }}
          className="fixed left-1/2 top-[max(14px,env(safe-area-inset-top))] z-[100] rounded-full bg-[#101814] px-4 py-2.5 text-[13px] font-semibold whitespace-nowrap text-white shadow-lg"
        >
          {text}
        </motion.div>
      )}
    </AnimatePresence>
  )
}

/* ---------- bottom sheet ---------- */
export function Sheet({ open, onClose, children, label }: { open: boolean; onClose: () => void; children: ReactNode; label: string }) {
  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div className="fixed inset-0 z-[80] bg-[rgb(10_20_16/0.32)]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={label}
            className="fixed inset-x-2 bottom-2 z-[90] mx-auto max-h-[85vh] max-w-[520px] overflow-y-auto rounded-[32px] bg-surface px-[22px] pt-2.5 pb-[calc(26px+env(safe-area-inset-bottom))] shadow-[0_-10px_40px_rgba(0,0,0,.18)] no-scrollbar"
            initial={{ y: '110%' }}
            animate={{ y: 0 }}
            exit={{ y: '110%' }}
            transition={{ type: 'spring', stiffness: 380, damping: 34 }}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={(_, i) => i.offset.y > 90 && onClose()}
          >
            <div className="mx-auto mb-3.5 h-[5px] w-10 rounded-full bg-line" />
            {children}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}

/* ---------- religious content helpers ---------- */
export function SourceChips({ sources }: { sources: Source[] }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {sources.map((s, i) => {
        const inner = (
          <>
            <Icon name="book" size={13} />
            <span>{s.label}</span>
            {s.grade && <span className="rounded-full bg-emerald/10 px-1.5 text-[11px] text-emerald">{s.grade}</span>}
          </>
        )
        const cls = 'inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-2.5 py-1 text-[12px] font-semibold text-muted'
        return s.url ? (
          <a key={i} href={s.url} target="_blank" rel="noopener noreferrer" className={cls + ' active:scale-95 transition-transform'} onClick={(e) => e.stopPropagation()}>
            {inner}
            <Icon name="link" size={12} />
          </a>
        ) : (
          <span key={i} className={cls}>
            {inner}
          </span>
        )
      })}
    </div>
  )
}

export function ReviewBadge({ item }: { item: Pick<ContentItem, 'status' | 'reviewer_name'> }) {
  if (item.status === 'published') {
    return item.reviewer_name ? <span className="text-[11px] font-semibold text-faint">Diperiksa {item.reviewer_name}</span> : null
  }
  return (
    <span className="inline-flex items-center rounded-full bg-[#FBEFD9] px-2 py-0.5 text-[10px] font-extrabold tracking-wider text-[#8A5A00]" title="Belum direview ustadz">
      {DEMO ? 'DRAF · BELUM DIREVIEW' : item.status.toUpperCase()}
    </span>
  )
}

/** Shown where content should be but nothing has been published yet. */
export function AwaitingReview({ what }: { what: string }) {
  return (
    <div className="card flex items-center gap-3 p-4 text-[14px] text-muted">
      <Icon name="shield" className="shrink-0 text-gold" />
      <span>{what} sedang menunggu pemeriksaan ustadz sebelum ditampilkan.</span>
    </div>
  )
}

/* ---------- controls ---------- */
export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => {
        vibrate(4)
        onChange(!on)
      }}
      className={`relative h-[31px] w-[51px] shrink-0 rounded-full transition-colors ${on ? 'bg-green' : 'bg-line'}`}
    >
      <span className={`absolute top-[2px] left-[2px] h-[27px] w-[27px] rounded-full bg-white shadow transition-transform duration-300 ${on ? 'translate-x-5' : ''}`} style={{ transitionTimingFunction: 'var(--ease-spring)' }} />
    </button>
  )
}

export function Segmented<T extends string | number>({ value, options, onChange }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  const idx = Math.max(0, options.findIndex((o) => o.value === value))
  return (
    <div className="relative flex rounded-2xl bg-line/60 p-1" role="tablist">
      <motion.div
        className="absolute top-1 bottom-1 rounded-xl bg-surface shadow-sm"
        style={{ width: `calc((100% - 8px) / ${options.length})` }}
        animate={{ left: `calc(4px + ${idx} * (100% - 8px) / ${options.length})` }}
        transition={{ type: 'spring', stiffness: 400, damping: 32 }}
      />
      {options.map((o) => (
        <button
          key={String(o.value)}
          role="tab"
          aria-selected={o.value === value}
          onClick={() => onChange(o.value)}
          className={`relative z-10 h-9 flex-1 rounded-xl text-[14px] font-bold ${o.value === value ? 'text-ink' : 'text-muted'}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Ring({ pct, size = 120, stroke = 12, color = 'var(--color-emerald)', track = 'var(--color-line)', children }: { pct: number; size?: number; stroke?: number; color?: string; track?: string; children?: ReactNode }) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - Math.min(1, Math.max(0, pct))) }}
          transition={{ type: 'spring', stiffness: 60, damping: 16 }}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">{children}</div>
    </div>
  )
}

/* ---------- screen layout with collapsing large title ---------- */
export function Screen({ title, subtitle, back, right, children, hero }: { title: string; subtitle?: ReactNode; back?: boolean | string; right?: ReactNode; children: ReactNode; hero?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const [y, setY] = useState(0)
  const nav = useNavigate()
  const compact = Math.min(1, Math.max(0, (y - 30) / 30))
  return (
    <div ref={ref} className="h-full overflow-y-auto no-scrollbar" onScroll={(e) => setY(e.currentTarget.scrollTop)}>
      <header
        className="glass fixed inset-x-0 top-0 z-30 flex h-[calc(52px+env(safe-area-inset-top))] items-end justify-center rounded-none border-x-0 border-t-0 pb-3 transition-opacity"
        style={{ opacity: compact, pointerEvents: compact > 0.5 ? 'auto' : 'none' }}
      >
        <div className="text-[16px] font-bold">{title}</div>
      </header>
      {back && (
        <button
          onClick={() => (typeof back === 'string' ? nav(back) : nav(-1))}
          aria-label="Kembali"
          className="glass fixed top-[calc(8px+env(safe-area-inset-top))] left-3 z-40 flex h-10 w-10 items-center justify-center rounded-full"
        >
          <Icon name="back" />
        </button>
      )}
      {right && <div className="fixed top-[calc(8px+env(safe-area-inset-top))] right-3 z-40">{right}</div>}
      {hero}
      <div className="mx-auto max-w-[560px] px-4 pt-[calc(56px+env(safe-area-inset-top))] pb-[140px]">
        <div style={{ opacity: 1 - compact * 0.9, transform: `translateY(${-compact * 6}px)` }}>
          <h1 className="m-0 text-[34px] leading-tight font-extrabold tracking-[-0.03em]">{title}</h1>
          {subtitle && <div className="mt-1 text-[15px] text-muted">{subtitle}</div>}
        </div>
        <div className="stagger mt-5 flex flex-col gap-4">{children}</div>
      </div>
    </div>
  )
}

export function SectionLabel({ children }: { children: ReactNode }) {
  return <div className="px-1 text-[12px] font-bold tracking-[0.06em] text-muted uppercase">{children}</div>
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="card p-6 text-center text-[14px] text-muted">{children}</div>
}
