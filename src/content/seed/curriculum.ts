import type { ContentItem, LessonData, LessonUnit } from '../types'

/**
 * Adwam's own staged curriculum (not copied from Iqro, which is copyrighted).
 * Ordering follows the common teaching sequence; every lesson is a DRAFT that the
 * ustadz must review. Audio examples are empty until an ustadz/qari records them.
 */

export const TAHAP = [
  { no: 1, title: 'Huruf hijaiyah', sub: 'Kenali 29 huruf satu per satu' },
  { no: 2, title: 'Harakat', sub: 'Fathah, kasrah, dhammah' },
  { no: 3, title: 'Huruf sambung', sub: 'Bentuk huruf di awal, tengah, akhir' },
  { no: 4, title: 'Tanwin, sukun, tasydid', sub: 'Bunyi -an -in -un, huruf mati, huruf ganda' },
  { no: 5, title: 'Mad', sub: 'Panjang dan pendek' },
  { no: 6, title: 'Tajwid dasar', sub: 'Nun mati, mim mati, qalqalah, lalu surat pendek' },
] as const

// glyph, nama, transliterasi konsonan untuk harakat
const LETTERS: [string, string, string][] = [
  ['ا', 'Alif', ''],
  ['ب', 'Ba', 'b'],
  ['ت', 'Ta', 't'],
  ['ث', 'Tsa', 'ts'],
  ['ج', 'Jim', 'j'],
  ['ح', 'Ha', 'h'],
  ['خ', 'Kho', 'kh'],
  ['د', 'Dal', 'd'],
  ['ذ', 'Dzal', 'dz'],
  ['ر', 'Ro', 'r'],
  ['ز', 'Zai', 'z'],
  ['س', 'Sin', 's'],
  ['ش', 'Syin', 'sy'],
  ['ص', 'Shod', 'sh'],
  ['ض', 'Dhod', 'dh'],
  ['ط', 'Tho', 'th'],
  ['ظ', 'Zho', 'zh'],
  ['ع', "'Ain", "'"],
  ['غ', 'Ghoin', 'gh'],
  ['ف', 'Fa', 'f'],
  ['ق', 'Qof', 'q'],
  ['ك', 'Kaf', 'k'],
  ['ل', 'Lam', 'l'],
  ['م', 'Mim', 'm'],
  ['ن', 'Nun', 'n'],
  ['و', 'Wau', 'w'],
  ['ه', 'Ha’', 'h'],
  ['ء', 'Hamzah', "'"],
  ['ي', 'Ya', 'y'],
]

const FATHAH = '\u064E'
const KASRAH = '\u0650'
const DHAMMAH = '\u064F'

/** Alif cannot carry harakat; use hamzah on alif instead. */
const base = (g: string) => (g === 'ا' ? 'أ' : g)
const withH = (g: string, h: string) => base(g) + h
const sound = (t: string, v: string) => (t === '' ? v : t + v)

function chunk<T>(arr: T[], n: number): T[][] {
  const out: T[][] = []
  for (let i = 0; i < arr.length; i += n) out.push(arr.slice(i, i + n))
  return out
}

interface Draft {
  tahap: number
  title: string
  minutes: number
  tip?: string
  units: LessonUnit[]
  surah?: LessonData['surah']
}

const drafts: Draft[] = []

// Tahap 1: huruf tunggal
const t1Groups = [LETTERS.slice(0, 5), LETTERS.slice(5, 10), LETTERS.slice(10, 15), LETTERS.slice(15, 20), LETTERS.slice(20, 25), LETTERS.slice(25)]
t1Groups.forEach((g) =>
  drafts.push({
    tahap: 1,
    title: g.map((l) => l[1]).join(', '),
    minutes: 5,
    tip: 'Dengarkan contoh, tirukan pelan-pelan. Tidak perlu buru-buru.',
    units: g.map(([ar, name]) => ({ ar, latin: name })),
  }),
)
drafts.push({
  tahap: 1,
  title: 'Huruf yang mirip',
  minutes: 6,
  tip: 'Perhatikan titiknya: jumlah dan letak titik membedakan huruf.',
  units: [
    ['ب', 'Ba'], ['ت', 'Ta'], ['ث', 'Tsa'], ['ج', 'Jim'], ['ح', 'Ha'], ['خ', 'Kho'],
    ['د', 'Dal'], ['ذ', 'Dzal'], ['ر', 'Ro'], ['ز', 'Zai'], ['ص', 'Shod'], ['ض', 'Dhod'],
  ].map(([ar, latin]) => ({ ar, latin })),
})

// Tahap 2: harakat
const harakat: [string, string, string][] = [
  [FATHAH, 'a', 'Fathah'],
  [KASRAH, 'i', 'Kasrah'],
  [DHAMMAH, 'u', 'Dhammah'],
]
const withVowel = LETTERS.filter((l) => l[0] !== 'ء')
for (const [mark, v, name] of harakat) {
  chunk(withVowel, 10).forEach((g, i) =>
    drafts.push({
      tahap: 2,
      title: `${name} (${i + 1})`,
      minutes: 6,
      tip: `${name} dibaca "${v}" pendek.`,
      units: g.map(([ar, , t]) => ({ ar: withH(ar, mark), latin: sound(t, v) })),
    }),
  )
}
drafts.push({
  tahap: 2,
  title: 'Campuran tiga harakat',
  minutes: 7,
  units: ['ب', 'ك', 'ل', 'م', 'ن', 'ر'].flatMap((g) => {
    const t = LETTERS.find((l) => l[0] === g)![2]
    return harakat.map(([mark, v]) => ({ ar: g + mark, latin: sound(t, v) }))
  }),
})

// Tahap 3: huruf sambung
const words3: [string, string][] = [
  ['كَتَبَ', 'kataba'], ['جَلَسَ', 'jalasa'], ['ذَهَبَ', 'dzahaba'], ['فَتَحَ', 'fataha'],
  ['خَلَقَ', 'khalaqa'], ['نَصَرَ', 'nashara'], ['سَمِعَ', "sami'a"], ['عَلِمَ', "'alima"],
  ['حَسِبَ', 'hasiba'], ['شَرِبَ', 'syariba'], ['كَبُرَ', 'kabura'], ['حَسُنَ', 'hasuna'],
]
chunk(words3, 4).forEach((g, i) =>
  drafts.push({
    tahap: 3,
    title: `Kata tiga huruf (${i + 1})`,
    minutes: 7,
    tip: 'Huruf yang sama bisa berubah bentuk saat disambung. Lihat titiknya.',
    units: g.map(([ar, latin]) => ({ ar, latin })),
  }),
)

// Tahap 4: tanwin, sukun, tasydid
drafts.push({
  tahap: 4,
  title: 'Tanwin',
  minutes: 6,
  tip: 'Tanwin dibaca seperti ada nun mati di akhir: -an, -in, -un.',
  units: ['ب', 'ر', 'م', 'ك'].flatMap((g) => {
    const t = LETTERS.find((l) => l[0] === g)![2]
    return [
      { ar: g + '\u064B', latin: t + 'an' },
      { ar: g + '\u064D', latin: t + 'in' },
      { ar: g + '\u064C', latin: t + 'un' },
    ]
  }),
})
drafts.push({
  tahap: 4,
  title: 'Sukun',
  minutes: 6,
  tip: 'Huruf bersukun dibaca mati, menempel pada huruf sebelumnya.',
  units: [
    ['أَبْ', 'ab'], ['إِنْ', 'in'], ['قُلْ', 'qul'], ['لَمْ', 'lam'], ['مِنْ', 'min'], ['عَنْ', "'an"],
  ].map(([ar, latin]) => ({ ar, latin })),
})
drafts.push({
  tahap: 4,
  title: 'Tasydid',
  minutes: 6,
  tip: 'Tasydid berarti huruf dibaca dua kali: mati lalu hidup.',
  units: [
    ['رَبَّ', 'rabba'], ['ثُمَّ', 'tsumma'], ['إِنَّ', 'inna'], ['حَقَّ', 'haqqa'], ['كُلَّ', 'kulla'], ['مَدَّ', 'madda'],
  ].map(([ar, latin]) => ({ ar, latin })),
})

// Tahap 5: mad
drafts.push({
  tahap: 5,
  title: "Mad thabi'i",
  minutes: 6,
  tip: 'Alif setelah fathah, ya mati setelah kasrah, wau mati setelah dhammah: panjang dua harakat.',
  units: [
    ['بَا', 'baa'], ['بِيْ', 'bii'], ['بُوْ', 'buu'], ['قَالَ', 'qaala'], ['قِيْلَ', 'qiila'], ['يَقُوْلُ', 'yaquulu'],
  ].map(([ar, latin]) => ({ ar, latin })),
})

// Tahap 6: tajwid dasar + surat pendek
drafts.push({ tahap: 6, title: 'Nun mati dan tanwin', minutes: 8, tip: 'Izhar, idgham, iqlab, ikhfa. Lihat penjelasan di menu Quran.', units: [] })
drafts.push({ tahap: 6, title: 'Mim mati', minutes: 6, units: [] })
drafts.push({ tahap: 6, title: 'Qalqalah', minutes: 6, units: [] })
drafts.push({ tahap: 6, title: 'Latihan: Al-Fatihah', minutes: 8, units: [], surah: { number: 1, from: 1, to: 7 } })
drafts.push({ tahap: 6, title: 'Latihan: Al-Ikhlas', minutes: 5, units: [], surah: { number: 112, from: 1, to: 4 } })
drafts.push({ tahap: 6, title: 'Latihan: Al-Falaq', minutes: 6, units: [], surah: { number: 113, from: 1, to: 5 } })
drafts.push({ tahap: 6, title: 'Latihan: An-Nas', minutes: 6, units: [], surah: { number: 114, from: 1, to: 6 } })

const counters: Record<number, number> = {}

export const lessons: ContentItem<LessonData>[] = drafts.map((d, i) => {
  counters[d.tahap] = (counters[d.tahap] ?? 0) + 1
  const no = counters[d.tahap]
  return {
    id: `lesson.t${d.tahap}.${String(no).padStart(2, '0')}`,
    kind: 'lesson',
    group: `tahap-${d.tahap}`,
    sort: i + 1,
    title: d.title,
    data: { tahap: d.tahap, no, minutes: d.minutes, tip: d.tip, units: d.units, surah: d.surah },
    sources: [{ label: 'Kurikulum Adwam (disusun sendiri), urutan mengacu Al-Qaidah An-Nuraniyah' }],
    status: 'draft',
  }
})
