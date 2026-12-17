import type { ContentItem, DzikirData, TajwidData } from '../types'

/**
 * DRAFT content prepared by Claude from general knowledge. Every hadith number, grade
 * and wording MUST be checked by the ustadz reviewer against the original kitab
 * before it is published. Nothing here is shown in production until published.
 */

export const motivation: ContentItem[] = [
  {
    id: 'hadith.belajar-quran',
    kind: 'hadith',
    group: 'motivasi',
    sort: 1,
    title: 'Sebaik-baik kalian',
    arabic: 'خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ',
    translation: 'Sebaik-baik kalian adalah orang yang belajar Al-Quran dan mengajarkannya.',
    sources: [{ label: 'HR. Al-Bukhari no. 5027', grade: 'Shahih', url: 'https://sunnah.com/bukhari:5027' }],
    status: 'draft',
  },
  {
    id: 'hadith.terbata-bata',
    kind: 'hadith',
    group: 'motivasi',
    sort: 2,
    title: 'Membaca terbata-bata tetap berpahala',
    translation:
      'Orang yang mahir membaca Al-Quran bersama para malaikat yang mulia lagi berbakti, dan orang yang membaca Al-Quran dengan terbata-bata dan merasa kesulitan, baginya dua pahala.',
    sources: [
      { label: 'HR. Al-Bukhari no. 4937', grade: 'Shahih', url: 'https://sunnah.com/bukhari:4937' },
      { label: 'HR. Muslim no. 798', grade: 'Shahih', url: 'https://sunnah.com/muslim:798' },
    ],
    status: 'draft',
  },
  {
    id: 'hadith.adwamuha',
    kind: 'hadith',
    group: 'motivasi',
    sort: 3,
    title: 'Sedikit tapi rutin',
    arabic: 'أَحَبُّ الْأَعْمَالِ إِلَى اللَّهِ أَدْوَمُهَا وَإِنْ قَلَّ',
    translation: 'Amalan yang paling dicintai Allah adalah yang paling kontinu walaupun sedikit.',
    sources: [
      { label: 'HR. Al-Bukhari no. 6464', grade: 'Shahih', url: 'https://sunnah.com/bukhari:6464' },
      { label: 'HR. Muslim no. 783', grade: 'Shahih', url: 'https://sunnah.com/muslim:783' },
    ],
    status: 'draft',
  },
  {
    id: 'ayat.al-baqarah-286',
    kind: 'ayat',
    group: 'motivasi',
    sort: 4,
    title: 'Sesuai kesanggupan',
    arabic: 'لَا يُكَلِّفُ ٱللَّهُ نَفْسًا إِلَّا وُسْعَهَا',
    latin: "La yukallifullahu nafsan illa wus'aha",
    translation: 'Allah tidak membebani seseorang melainkan sesuai dengan kesanggupannya.',
    body: 'Pelan-pelan sesuai kemampuan, yang penting rutin.',
    sources: [{ label: 'QS. Al-Baqarah: 286', url: 'https://quran.com/2/286' }],
    status: 'draft',
  },
  {
    id: 'ayat.asy-syarh-5',
    kind: 'ayat',
    group: 'motivasi',
    sort: 5,
    title: 'Bersama kesulitan ada kemudahan',
    arabic: 'فَإِنَّ مَعَ ٱلْعُسْرِ يُسْرًا',
    latin: "Fa inna ma'al-'usri yusra",
    translation: 'Maka sesungguhnya bersama kesulitan ada kemudahan.',
    body: 'Saat terasa berat, tetap lanjutkan sedikit demi sedikit.',
    sources: [{ label: 'QS. Asy-Syarh: 5', url: 'https://quran.com/94/5' }],
    status: 'draft',
  },
  {
    id: 'ayat.ar-rad-28',
    kind: 'ayat',
    group: 'motivasi',
    sort: 6,
    title: 'Hati menjadi tenteram',
    arabic: 'أَلَا بِذِكْرِ ٱللَّهِ تَطْمَئِنُّ ٱلْقُلُوبُ',
    latin: "Ala bidzikrillahi tathma'innul-qulub",
    translation: 'Ingatlah, hanya dengan mengingat Allah hati menjadi tenteram.',
    body: 'Luangkan satu menit untuk dzikir hari ini.',
    sources: [{ label: "QS. Ar-Ra'd: 28", url: 'https://quran.com/13/28' }],
    status: 'draft',
  },
  {
    id: 'hadith.sedekah-tidak-mengurangi',
    kind: 'hadith',
    group: 'sedekah',
    sort: 7,
    title: 'Sedekah tidak mengurangi harta',
    arabic: 'مَا نَقَصَتْ صَدَقَةٌ مِنْ مَالٍ',
    translation: 'Sedekah tidak akan mengurangi harta.',
    sources: [{ label: 'HR. Muslim no. 2588', grade: 'Shahih', url: 'https://sunnah.com/muslim:2588' }],
    status: 'draft',
  },
  {
    id: 'fadhilah.112',
    kind: 'hadith',
    group: 'fadhilah-surah',
    sort: 8,
    title: 'Keutamaan Al-Ikhlas',
    translation: 'Surat Al-Ikhlas setara dengan sepertiga Al-Quran.',
    sources: [{ label: 'HR. Al-Bukhari no. 5013', grade: 'Shahih', url: 'https://sunnah.com/bukhari:5013' }],
    status: 'draft',
  },
]

export const dzikirBadaSholat: ContentItem<DzikirData>[] = [
  ['subhanallah', 'Tasbih', 'سُبْحَانَ ٱللَّهِ', 'Subhanallah', 'Maha Suci Allah', 33],
  ['alhamdulillah', 'Tahmid', 'ٱلْحَمْدُ لِلَّهِ', 'Alhamdulillah', 'Segala puji bagi Allah', 33],
  ['allahu-akbar', 'Takbir', 'ٱللَّهُ أَكْبَرُ', 'Allahu akbar', 'Allah Maha Besar', 33],
  [
    'tahlil',
    'Penyempurna seratus',
    'لَا إِلَٰهَ إِلَّا ٱللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ ٱلْمُلْكُ وَلَهُ ٱلْحَمْدُ وَهُوَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ',
    "La ilaha illallahu wahdahu la syarika lah, lahul-mulku wa lahul-hamdu wa huwa 'ala kulli syai'in qadir",
    'Tidak ada sesembahan yang berhak disembah selain Allah semata, tiada sekutu bagi-Nya. Milik-Nya kerajaan dan pujian, dan Dia Maha Kuasa atas segala sesuatu.',
    1,
  ],
].map(([slug, title, arabic, latin, translation, count], i) => ({
  id: `dzikir.bada.${slug}`,
  kind: 'dzikir' as const,
  group: 'bada-sholat',
  sort: i + 1,
  title: title as string,
  arabic: arabic as string,
  latin: latin as string,
  translation: translation as string,
  data: { count: count as number, when: 'both' as const },
  sources: [{ label: 'HR. Muslim no. 597', grade: 'Shahih', url: 'https://sunnah.com/muslim:597' }],
  status: 'draft' as const,
}))

export const sunnahPrayers: ContentItem<{ key: string; rakaat: string; when: string }>[] = [
  {
    id: 'sunnah.rawatib',
    kind: 'sunnah',
    sort: 1,
    title: 'Sunnah rawatib 12 rakaat',
    body: '2 rakaat sebelum Subuh, 4 sebelum Dzuhur dan 2 sesudahnya, 2 sesudah Maghrib, 2 sesudah Isya.',
    translation:
      'Barangsiapa sholat dua belas rakaat dalam sehari semalam, akan dibangunkan baginya rumah di surga.',
    data: { key: 'rawatib', rakaat: '12', when: 'Sekitar sholat wajib' },
    sources: [
      { label: 'HR. Muslim no. 728', grade: 'Shahih', url: 'https://sunnah.com/muslim:728' },
      { label: "HR. At-Tirmidzi no. 415 (rincian)", grade: 'Hasan shahih', url: 'https://sunnah.com/tirmidhi:415' },
    ],
    status: 'draft',
  },
  {
    id: 'sunnah.dhuha',
    kind: 'sunnah',
    sort: 2,
    title: 'Dhuha',
    body: 'Setelah matahari naik, sebelum Dzuhur. Minimal 2 rakaat.',
    data: { key: 'dhuha', rakaat: 'min. 2', when: 'Setelah matahari naik' },
    sources: [{ label: 'HR. Muslim no. 720', grade: 'Shahih', url: 'https://sunnah.com/muslim:720' }],
    status: 'draft',
  },
  {
    id: 'sunnah.witir',
    kind: 'sunnah',
    sort: 3,
    title: 'Qiyamul lail dan witir',
    body: 'Setelah Isya sampai sebelum Subuh. Witir dijadikan penutup sholat malam.',
    translation: 'Jadikanlah akhir sholat malam kalian witir.',
    data: { key: 'witir', rakaat: 'ganjil', when: 'Setelah Isya' },
    sources: [
      { label: 'HR. Al-Bukhari no. 998', grade: 'Shahih', url: 'https://sunnah.com/bukhari:998' },
      { label: 'HR. Muslim no. 751', grade: 'Shahih', url: 'https://sunnah.com/muslim:751' },
    ],
    status: 'draft',
  },
]

const TUHFAH = { label: 'Matan Tuhfatul Athfal, Syaikh Sulaiman Al-Jamzuri' }
const JAZARI = { label: 'Al-Muqaddimah Al-Jazariyyah, Imam Ibnul Jazari' }
const HIDAYAH = { label: 'Hidayatul Mustafid, Syaikh Muhammad Al-Mahmud' }

/** Colours follow the alquran.cloud quran-tajweed tags (riwayat Hafsh 'an 'Ashim). */
export const tajwid: ContentItem<TajwidData>[] = [
  ['ghunnah', 'Ghunnah', ['g'], '#C7356A', 'Nun atau mim bertasydid dibaca dengan dengung.', 'Tahan dengung sekitar dua harakat.', [TUHFAH]],
  ['ikhfa', "Ikhfa' haqiqi", ['f'], '#B25E00', 'Nun mati atau tanwin bertemu salah satu dari 15 huruf ikhfa, dibaca samar dengan dengung.', 'Siapkan lidah ke huruf berikutnya sambil berdengung, jangan ditekan.', [TUHFAH]],
  ['ikhfa-syafawi', "Ikhfa' syafawi", ['c'], '#B25E00', 'Mim mati bertemu ba, dibaca samar dengan dengung.', 'Bibir dirapatkan ringan sambil berdengung, lalu masuk ke ba.', [TUHFAH]],
  ['idgham-bighunnah', 'Idgham bighunnah', ['a'], '#2E7D4F', 'Nun mati atau tanwin bertemu ي ن م و, dilebur dengan dengung.', 'Nun tidak dibaca, langsung masuk ke huruf berikutnya sambil berdengung.', [TUHFAH]],
  ['idgham-bilaghunnah', 'Idgham bilaghunnah', ['u'], '#5E8C78', 'Nun mati atau tanwin bertemu ل atau ر, dilebur tanpa dengung.', 'Nun tidak terdengar, langsung baca lam atau ra bertasydid.', [TUHFAH]],
  ['idgham-syafawi', 'Idgham mimi', ['w'], '#2E7D4F', 'Mim mati bertemu mim, dilebur dengan dengung.', 'Baca satu mim bertasydid dengan dengung.', [TUHFAH]],
  ['idgham-mutajanisain', 'Idgham mutajanisain', ['d'], '#7A8580', 'Dua huruf yang makhrajnya sama tetapi sifatnya berbeda bertemu, huruf pertama mati.', 'Huruf pertama dilebur ke huruf kedua.', [HIDAYAH]],
  ['idgham-mutaqaribain', 'Idgham mutaqaribain', ['b'], '#7A8580', 'Dua huruf yang makhraj dan sifatnya berdekatan bertemu, huruf pertama mati.', 'Huruf pertama dilebur ke huruf kedua.', [HIDAYAH]],
  ['iqlab', 'Iqlab', ['i'], '#1F55AD', 'Nun mati atau tanwin bertemu ba, nun berubah menjadi mim dengan dengung.', 'Ganti bunyi nun menjadi mim samar dengan dengung, bibir rapat ringan.', [TUHFAH]],
  ['qalqalah', 'Qalqalah', ['q'], '#2563C9', 'Huruf ق ط ب ج د yang mati atau diwaqafkan dibaca memantul.', 'Pantulkan ringan tanpa menambah harakat.', [JAZARI]],
  ['mad-thabii', "Mad thabi'i", ['n'], '#8A3FD1', 'Mad asli, dibaca panjang dua harakat.', 'Panjangkan dua harakat, tidak lebih.', [TUHFAH]],
  ['mad-jaiz', "Mad jaiz munfashil", ['p'], '#9C4DCC', 'Huruf mad bertemu hamzah di kata berikutnya. Boleh dipanjangkan 2, 4, atau 5 harakat.', 'Pilih satu ukuran panjang dan konsisten.', [TUHFAH]],
  ['mad-wajib', 'Mad wajib muttashil', ['o'], '#6B2FB0', 'Huruf mad bertemu hamzah dalam satu kata. Wajib dipanjangkan 4 atau 5 harakat.', 'Panjangkan 4 atau 5 harakat.', [TUHFAH]],
  ['mad-lazim', 'Mad lazim', ['m'], '#4B1E8A', 'Huruf mad bertemu sukun asli atau tasydid. Dipanjangkan 6 harakat.', 'Panjangkan enam harakat.', [TUHFAH]],
  ['lam-syamsiyah', 'Alif lam syamsiyah', ['l'], '#7A8580', 'Alif lam bertemu huruf syamsiyah, lam tidak dibaca.', 'Langsung masuk ke huruf bertasydid setelahnya.', [TUHFAH]],
  ['hamzah-washal', 'Hamzah washal', ['h'], '#9AA39E', 'Hamzah yang dibaca saat memulai dan tidak dibaca saat disambung.', 'Saat menyambung bacaan, hamzah ini dilewati.', [HIDAYAH]],
  ['huruf-tidak-dibaca', 'Huruf tidak dibaca', ['s'], '#9AA39E', 'Huruf yang tertulis tetapi tidak dibaca.', 'Lewati huruf ini.', [HIDAYAH]],
].map(([slug, title, codes, color, body, how, sources], i) => ({
  id: `tajwid.${slug}`,
  kind: 'tajwid' as const,
  sort: i + 1,
  title: title as string,
  body: body as string,
  data: { codes: codes as string[], color: color as string, how: how as string },
  sources: sources as { label: string }[],
  status: 'draft' as const,
}))

export const references: ContentItem[] = [
  ['Al-Quran Al-Karim, riwayat Hafsh dari ‘Ashim', 'Teks Arab dari Tanzil/alquran.cloud, terjemahan Kemenag RI.'],
  ['Shahih Al-Bukhari dan Shahih Muslim', 'Rujukan utama hadits.'],
  ['Dzikir Pagi Petang, Ustadz Yazid bin Abdul Qadir Jawas', 'Rujukan teks dzikir pagi dan petang.'],
  ['Silsilah Al-Ahadits Ash-Shahihah dan Shahih At-Targhib, Syaikh Al-Albani', 'Rujukan derajat hadits.'],
  ['Matan Tuhfatul Athfal, Syaikh Sulaiman Al-Jamzuri', 'Tajwid dasar.'],
  ['Al-Muqaddimah Al-Jazariyyah, Imam Ibnul Jazari', 'Makhraj dan sifat huruf.'],
].map(([title, body], i) => ({
  id: `reference.${i + 1}`,
  kind: 'reference' as const,
  sort: i + 1,
  title,
  body,
  sources: [{ label: title }],
  status: 'draft' as const,
}))
