import type { SVGProps } from 'react'

/** Custom themed line icons (from the approved prototype). No living beings. */
export const PATHS = {
  home: 'M4 10.5L12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-4a2.5 2.5 0 0 0-5 0v4H5a1 1 0 0 1-1-1z',
  belajar: 'M6 21V10a6 6 0 0 1 12 0v11zM12 8.5v8M3 21h18', // mihrab
  quran: 'M3.5 6.5c3-1.3 5.8-.9 8.5 1 2.7-1.9 5.5-2.3 8.5-1v10c-3-1.3-5.8-.9-8.5 1-2.7-1.9-5.5-2.3-8.5-1zM12 7.5v10M6 21l6-3.5 6 3.5', // mushaf on rehal
  sholat: 'M12 3c.5 2.5 5 3.5 5 8H7c0-4.5 4.5-5.5 5-8zM5 21v-8h14v8M10 21v-3.5a2 2 0 0 1 4 0V21M3 21h18', // dome
  target: 'M12 3l2.2 3.8L18.4 6l-.8 4.2L21 12l-3.4 1.8.8 4.2-4.2-.8L12 21l-2.2-3.8-4.2.8.8-4.2L3 12l3.4-1.8L5.6 6l4.2.8z',
  coin: 'M9 10a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM9 13v6M17.5 2.5a4 4 0 1 0 3.5 6 3.2 3.2 0 0 1-3.5-6z',
  box: 'M4 9h16v11H4zM6 9V6h12v3M12 12.5a2 2 0 1 0 1.6 3.2 1.6 1.6 0 0 1-1.6-3.2z',
  play: 'M8 5v14l11-7z',
  pause: 'M7 5h3v14H7zM14 5h3v14h-3z',
  stop: 'M6 6h12v12H6z',
  map: 'M9 4L3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14',
  book: 'M6 3h11a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM4 18a2 2 0 0 1 2-2h12',
  list: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
  compass: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM15.5 8.5l-2 5-5 2 2-5z',
  ring: 'M12 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM12 17v2.5M10.5 21.5h3',
  plus: 'M12 5v14M5 12h14',
  check: 'M5 12l5 5 9-10',
  close: 'M6 6l12 12M18 6L6 18',
  back: 'M15 5l-7 7 7 7',
  chevron: 'M9 5l7 7-7 7',
  mic: 'M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3',
  speaker: 'M4 9h4l5-4v14l-5-4H4zM16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12',
  bookmark: 'M6 3h12v18l-6-4-6 4z',
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4',
  eye: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  eyeOff: 'M3 3l18 18M10.6 6.1A10 10 0 0 1 12 6c6.5 0 10 6 10 6a17 17 0 0 1-3.2 3.9M6.6 6.6C3.8 8.4 2 12 2 12s3.5 7 10 7a9.6 9.6 0 0 0 4.4-1',
  bell: 'M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4',
  pin: 'M12 21s7-6.5 7-12a7 7 0 0 0-14 0c0 5.5 7 12 7 12zM12 6.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z',
  cup: 'M4 8h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 10h1.5a2.5 2.5 0 0 1 0 5H17M8 3v2M12 3v2',
  shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z',
  gear: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-2.7 1.1V21a2 2 0 0 1-4 0v-.1a1.6 1.6 0 0 0-2.7-1.1l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0-1.1-2.7H3a2 2 0 0 1 0-4h.1a1.6 1.6 0 0 0 1.1-2.7l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 2.7-1.1V3a2 2 0 0 1 4 0v.1a1.6 1.6 0 0 0 2.7 1.1l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0 1.1 2.7H21a2 2 0 0 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z',
  link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
  logout: 'M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 16l-4-4 4-4M6 12h10',
  refresh: 'M20 11a8 8 0 0 0-14.9-4M4 4v4h4M4 13a8 8 0 0 0 14.9 4M20 20v-4h-4',
  // per prayer
  subuh: 'M3 18h18M7 18a5 5 0 0 1 10 0M12 7v3M5.6 11.6l1.6 1.6M18.4 11.6l-1.6 1.6',
  terbit: 'M3 18h18M7 18a5 5 0 0 1 10 0M12 11V6M9.5 8.5L12 6l2.5 2.5',
  dzuhur: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M4 12H2M22 12h-2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5',
  ashar: 'M15 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM3 20h18M15 3v2M8.5 6.5L10 8M21 12h-1',
  maghrib: 'M3 17h18M7 17a5 5 0 0 1 10 0M6 21h12M12 8v3M5 12l1.4 1.4M19 12l-1.4 1.4',
  isya: 'M19 14.5A7.5 7.5 0 1 1 9.5 5a6 6 0 0 0 9.5 9.5zM17 3l.6 1.4L19 5l-1.4.6L17 7l-.6-1.4L15 5l1.4-.6z',
  lantern: 'M9 3h6M12 3v2M8 7h8l1 3v7l-1 3H8l-1-3v-7zM7 10h10M7 17h10M12 11v5',
  masjid: 'M12 3c.5 2.5 5 3.5 5 8H7c0-4.5 4.5-5.5 5-8zM5 21v-8h14v8M10 21v-3.5a2 2 0 0 1 4 0V21',
  yatim: 'M4 11l8-6 8 6v9H4zM12 13.5a2 2 0 1 0 1.6 3.2 1.6 1.6 0 0 1-1.6-3.2z',
  keluarga: 'M3 11l9-7 9 7M5 10v10h14V10M10 20v-5h4v5',
  calendar: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
} as const

export type IconName = keyof typeof PATHS

export function Icon({ name, size = 22, strokeWidth = 2, fillOpacity, ...rest }: { name: IconName; size?: number; strokeWidth?: number; fillOpacity?: number } & SVGProps<SVGSVGElement>) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={fillOpacity ? 'currentColor' : 'none'}
      fillOpacity={fillOpacity}
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...rest}
    >
      <path d={PATHS[name]} />
    </svg>
  )
}

/* Illustrated tiles (Home quick actions) */
export function KiblatArt() {
  return (
    <svg width="42" height="42" viewBox="0 0 40 40" aria-hidden="true">
      <circle cx="20" cy="20" r="17" fill="none" stroke="#B8975A" strokeWidth="1.6" strokeDasharray="2 3" />
      <path d="M20 2l2.6 5h-5.2z" fill="#B8975A" />
      <path d="M12 16l4-3h12l-4 3z" fill="#3A3A3A" />
      <path d="M24 16l4-3v12l-4 3z" fill="#1E1E1E" />
      <rect x="12" y="16" width="12" height="12" rx="1.5" fill="#111111" />
      <rect x="12" y="19" width="12" height="2.2" fill="#C9A45C" />
    </svg>
  )
}

export function DzikirArt({ value = 33 }: { value?: number }) {
  return (
    <svg width="42" height="42" viewBox="0 0 40 40" aria-hidden="true">
      <circle cx="20" cy="20" r="14" fill="none" stroke="#D3DFD7" strokeWidth="4.5" />
      <circle cx="20" cy="20" r="14" fill="none" stroke="#5E8C78" strokeWidth="4.5" strokeLinecap="round" strokeDasharray="88" strokeDashoffset={88 - (88 * Math.min(value, 100)) / 100} transform="rotate(-90 20 20)" />
      <text x="20" y="24" textAnchor="middle" fontSize="11" fontWeight="800" fill="#2F5D4E" fontFamily="Inter, sans-serif">
        {value}
      </text>
    </svg>
  )
}

export function SedekahArt() {
  return (
    <svg width="42" height="42" viewBox="0 0 40 40" aria-hidden="true">
      <ellipse cx="16" cy="31" rx="10" ry="3.5" fill="#9C7C4A" />
      <rect x="6" y="25" width="20" height="6" fill="#DCC08A" />
      <ellipse cx="16" cy="25" rx="10" ry="3.5" fill="#EAD7AE" />
      <rect x="6" y="19" width="20" height="6" fill="#DCC08A" />
      <ellipse cx="16" cy="19" rx="10" ry="3.5" fill="#F6ECD4" />
      <circle cx="29" cy="11" r="7.5" fill="#F2EDE2" />
      <circle cx="29" cy="11" r="4.6" fill="#B8975A" />
      <circle cx="31" cy="9.6" r="4" fill="#F2EDE2" />
    </svg>
  )
}

export function MushafArt() {
  return (
    <svg width="42" height="42" viewBox="0 0 40 40" aria-hidden="true">
      <path d="M5 11c5-2 10-1 15 2.5V29c-5-3.5-10-4.5-15-2.5z" fill="#FFFFFF" stroke="#A9BCCB" strokeWidth="1" />
      <path d="M35 11c-5-2-10-1-15 2.5V29c5-3.5 10-4.5 15-2.5z" fill="#F4F7FA" stroke="#A9BCCB" strokeWidth="1" />
      <path d="M9 16h7M9 19h7M9 22h5M24 16h7M24 19h7M24 22h5" stroke="#8FB0C8" strokeWidth="1.3" strokeLinecap="round" />
      <path d="M8 35l12-6 12 6M11 37l9-8 9 8" stroke="#B8975A" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/** Kaaba mark used on the compass. */
export function KaabaMark({ size = 34 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <path d="M10 14l5-4h15l-5 4z" fill="#3A3A3A" />
      <path d="M25 14l5-4v15l-5 4z" fill="#1E1E1E" />
      <rect x="10" y="14" width="15" height="15" rx="1.5" fill="#111" />
      <rect x="10" y="18" width="15" height="2.6" fill="#C9A45C" />
    </svg>
  )
}

export function MosqueSilhouette({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 390 100" preserveAspectRatio="none" className={className} aria-hidden="true">
      <path d="M0 100V38h40v-26l7-12 7 12v26h26a36 36 0 0 1 72 0h18v-14a16 16 0 0 1 32 0v14h40a52 52 0 0 1 104 0h18v-34l7-13 7 13v34h12v62z" fill="rgba(0,0,0,.3)" />
    </svg>
  )
}
