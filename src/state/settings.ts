import { DEFAULT_SOUND } from '../content/sounds'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { DEFAULT_PLACE, type Place, type WajibKey } from '../lib/prayer'

export type Goal = 'nol' | 'lancar' | 'disiplin' | 'ramadhan'

export interface Settings {
  onboarded: boolean
  goal: Goal
  startTahap: number
  place: Place
  placeFromGps: boolean
  dailyMinutes: number
  daysPerWeek: number
  /** Mon..Sun learning days, 1 = active */
  learnDays: number[]
  /** monthly kurban deposit plan */
  kurbanMonthly: number
  ngajiTime: string // "HH:MM"
  notify: Record<WajibKey | 'ngaji', boolean>
  latinOn: boolean
  translationOn: boolean
  tajwidOn: boolean
  arabicSize: number // px
  mushafStyle: 'indonesia' | 'madinah'
  theme: 'system' | 'light' | 'dark'
  hideAmounts: boolean
  sedekahMonthlyTarget: number
  quranLast: { surah: number; ayah: number } | null
  khatamTargetDays: number
  qari: string
  /** reminder sound id from content/sounds.ts */
  notifSound: string
  /** coachmark tours already shown */
  coachSeen: Record<string, boolean>
  readMode: 'belajar' | 'mushaf' | 'hafalan' | 'terjemah'
  hafal: Record<number, 1>
  bookmarks: { s: number; a: number; t: number }[] // saved ayat, newest first // global ayah numbers marked as memorised
  /** fasting: planned days (YYYY-MM-DD -> kind), completed days, qadha owed, hijri offset (sidang isbat) */
  puasa: { plan: Record<string, string>; done: Record<string, string>; qadha: number; qadhaHide: boolean; hijriOffset: number; remind: boolean }
  /** Android widgets: Adwam colours or the wallpaper's (Material You, Android 12+) */
  widgetTheme: 'adwam' | 'wallpaper'
  set: (p: Partial<Settings>) => void
}

export const useSettings = create<Settings>()(
  persist(
    (set) => ({
      onboarded: false,
      goal: 'nol',
      startTahap: 1,
      place: DEFAULT_PLACE,
      widgetTheme: 'adwam',
      placeFromGps: false,
      dailyMinutes: 10,
      daysPerWeek: 7,
      learnDays: [1, 1, 1, 1, 1, 1, 1],
      kurbanMonthly: 500_000,
      ngajiTime: '20:00',
      notify: { subuh: true, dzuhur: true, ashar: true, maghrib: true, isya: true, ngaji: true },
      latinOn: false,
      translationOn: true,
      tajwidOn: true,
      arabicSize: 30,
      mushafStyle: 'indonesia',
      theme: 'system',
      hideAmounts: false,
      sedekahMonthlyTarget: 500_000,
      quranLast: null,
      khatamTargetDays: 0,
      qari: 'ar.alafasy',
      notifSound: DEFAULT_SOUND,
      coachSeen: {},
      readMode: 'belajar',
      hafal: {},
      bookmarks: [],
      puasa: { plan: {}, done: {}, qadha: 0, qadhaHide: false, hijriOffset: 0, remind: true },
      set: (p) => set(p),
    }),
    { name: 'adwam-settings', version: 1 },
  ),
)
