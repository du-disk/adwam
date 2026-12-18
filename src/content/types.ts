/** Every religious text in the app is a ContentItem and must pass ustadz review. */
export type ContentStatus = 'draft' | 'reviewed' | 'published'

export type ContentKind =
  | 'hadith' // hadits motivasi / keutamaan
  | 'ayat' // ayat pilihan (teks dari mushaf, tetap dengan rujukan)
  | 'dzikir' // dzikir pagi petang, ba'da sholat
  | 'sunnah' // keterangan sholat sunnah
  | 'tajwid' // penjelasan hukum tajwid
  | 'tafsir' // tafsir ringkas per ayat
  | 'lesson' // pelajaran baca Quran bertahap
  | 'reference' // halaman Rujukan: kitab yang dipakai

export interface Source {
  /** e.g. "HR. Muslim no. 2723" or "QS. Al-Baqarah: 255" or "Tuhfatul Athfal" */
  label: string
  /** derajat menurut ulama hadits, e.g. "Shahih", "Hasan" */
  grade?: string
  url?: string
}

export interface ContentItem<D = unknown> {
  id: string // stable slug, e.g. "dzikir.pagi.ayat-kursi"
  kind: ContentKind
  group?: string // e.g. "pagi", "petang", "tahap-1"
  sort: number
  title: string
  arabic?: string
  latin?: string
  translation?: string
  body?: string
  data?: D
  sources: Source[]
  status: ContentStatus
  reviewed_by?: string | null
  reviewer_name?: string | null
  reviewed_at?: string | null
  review_note?: string | null
  updated_at?: string
}

export interface DzikirData {
  count: number
  /** variant text used only in the petang version */
  petang?: { title?: string; arabic?: string; latin?: string; translation?: string }
  /** whether the item belongs in pagi, petang or both */
  when: 'both' | 'pagi' | 'petang'
  /** dzikir ba'da sholat: only after these prayers */
  after?: ('subuh' | 'maghrib')[]
}

export interface LessonUnit {
  ar: string
  latin: string
  note?: string
  audio?: string | null
}

export interface LessonData {
  tahap: number
  no: number
  minutes: number
  tip?: string
  units: LessonUnit[]
  /** "Surah practice" lessons point to Quran ayat instead of units. */
  surah?: { number: number; from: number; to: number }
}

export interface TajwidData {
  /** alquran.cloud quran-tajweed tag code(s) this rule colours */
  codes: string[]
  color: string
  how: string
}
