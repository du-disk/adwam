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

/**
 * Dzikir setelah sholat wajib, in the order commonly taught from the sahih narrations.
 * Every item is a DRAFT until checked by the ustadz (hadith numbers, wording, grading).
 */
type BadaRow = [slug: string, title: string, arabic: string, latin: string, translation: string, count: number, sources: { label: string; grade?: string; url?: string }[], after?: ('subuh' | 'maghrib')[]]
const M591 = { label: 'HR. Muslim no. 591', grade: 'Shahih', url: 'https://sunnah.com/muslim:591' }
const M597 = { label: 'HR. Muslim no. 597', grade: 'Shahih', url: 'https://sunnah.com/muslim:597' }
const TAHLIL = 'لَا إِلَٰهَ إِلَّا ٱللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ ٱلْمُلْكُ وَلَهُ ٱلْحَمْدُ وَهُوَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ'
const TAHLIL_L = "La ilaha illallahu wahdahu la syarika lah, lahul-mulku wa lahul-hamdu wa huwa 'ala kulli syai'in qadir"
const TAHLIL_T = 'Tidak ada sesembahan yang berhak disembah selain Allah semata, tiada sekutu bagi-Nya. Milik-Nya kerajaan dan pujian, dan Dia Maha Kuasa atas segala sesuatu.'
const BADA: BadaRow[] = [
  ['istighfar', 'Istighfar', 'أَسْتَغْفِرُ ٱللَّهَ', 'Astaghfirullah', 'Aku memohon ampun kepada Allah.', 3, [M591]],
  ['antas-salam', 'Allahumma antas salam', 'ٱللَّهُمَّ أَنْتَ ٱلسَّلَامُ وَمِنْكَ ٱلسَّلَامُ، تَبَارَكْتَ يَا ذَا ٱلْجَلَالِ وَٱلْإِكْرَامِ',
    "Allahumma antas-salam wa minkas-salam, tabarakta ya dzal-jalali wal-ikram",
    'Ya Allah, Engkaulah As-Salam (Yang Maha Selamat) dan dari-Mu keselamatan. Maha Berkah Engkau, wahai Pemilik keagungan dan kemuliaan.', 1, [M591]],
  ['la-mania', 'Tahlil dan la mani\'a', TAHLIL + '، ٱللَّهُمَّ لَا مَانِعَ لِمَا أَعْطَيْتَ، وَلَا مُعْطِيَ لِمَا مَنَعْتَ، وَلَا يَنْفَعُ ذَا ٱلْجَدِّ مِنْكَ ٱلْجَدُّ',
    TAHLIL_L + ". Allahumma la mani'a lima a'thaita, wa la mu'thiya lima mana'ta, wa la yanfa'u dzal-jaddi minkal-jadd",
    TAHLIL_T + ' Ya Allah, tidak ada yang dapat menghalangi apa yang Engkau beri, tidak ada yang dapat memberi apa yang Engkau halangi, dan tidak bermanfaat kekayaan orang yang kaya di hadapan-Mu.', 1,
    [{ label: 'HR. Al-Bukhari no. 844', grade: 'Shahih', url: 'https://sunnah.com/bukhari:844' }, { label: 'HR. Muslim no. 593', grade: 'Shahih', url: 'https://sunnah.com/muslim:593' }]],
  ['la-haula', 'Tahlil Ibnu Az-Zubair', TAHLIL + '، لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِٱللَّهِ، لَا إِلَٰهَ إِلَّا ٱللَّهُ وَلَا نَعْبُدُ إِلَّا إِيَّاهُ، لَهُ ٱلنِّعْمَةُ وَلَهُ ٱلْفَضْلُ وَلَهُ ٱلثَّنَاءُ ٱلْحَسَنُ، لَا إِلَٰهَ إِلَّا ٱللَّهُ مُخْلِصِينَ لَهُ ٱلدِّينَ وَلَوْ كَرِهَ ٱلْكَافِرُونَ',
    TAHLIL_L + ". La haula wa la quwwata illa billah. La ilaha illallahu wa la na'budu illa iyyah, lahun-ni'matu wa lahul-fadhlu wa lahuts-tsana'ul-hasan. La ilaha illallahu mukhlishina lahud-din wa lau karihal-kafirun",
    TAHLIL_T + ' Tidak ada daya dan kekuatan kecuali dengan pertolongan Allah. Tidak ada sesembahan yang berhak disembah selain Allah, dan kami tidak beribadah kecuali kepada-Nya. Milik-Nya nikmat, karunia dan pujian yang baik. Tidak ada sesembahan yang berhak disembah selain Allah, dengan memurnikan agama untuk-Nya walaupun orang kafir tidak suka.', 1,
    [{ label: 'HR. Muslim no. 594', grade: 'Shahih', url: 'https://sunnah.com/muslim:594' }]],
  ['subhanallah', 'Tasbih', 'سُبْحَانَ ٱللَّهِ', 'Subhanallah', 'Maha Suci Allah', 33, [M597]],
  ['alhamdulillah', 'Tahmid', 'ٱلْحَمْدُ لِلَّهِ', 'Alhamdulillah', 'Segala puji bagi Allah', 33, [M597]],
  ['allahu-akbar', 'Takbir', 'ٱللَّهُ أَكْبَرُ', 'Allahu akbar', 'Allah Maha Besar', 33, [M597]],
  ['tahlil', 'Penyempurna seratus', TAHLIL, TAHLIL_L, TAHLIL_T, 1, [M597]],
  ['ayat-kursi', 'Ayat Kursi', 'ٱللَّهُ لَآ إِلَٰهَ إِلَّا هُوَ ٱلْحَىُّ ٱلْقَيُّومُ ۚ لَا تَأْخُذُهُۥ سِنَةٌ وَلَا نَوْمٌ ۚ لَّهُۥ مَا فِى ٱلسَّمَٰوَٰتِ وَمَا فِى ٱلْأَرْضِ ۗ مَن ذَا ٱلَّذِى يَشْفَعُ عِندَهُۥٓ إِلَّا بِإِذْنِهِۦ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَىْءٍ مِّنْ عِلْمِهِۦٓ إِلَّا بِمَا شَآءَ ۚ وَسِعَ كُرْسِيُّهُ ٱلسَّمَٰوَٰتِ وَٱلْأَرْضَ ۖ وَلَا يَـُٔودُهُۥ حِفْظُهُمَا ۚ وَهُوَ ٱلْعَلِىُّ ٱلْعَظِيمُ',
    "Allahu la ilaha illa huwal-hayyul-qayyum. La ta'khudzuhu sinatuw wa la naum. Lahu ma fis-samawati wa ma fil-ardh. Man dzal-ladzi yasyfa'u 'indahu illa bi-idznih. Ya'lamu ma baina aidihim wa ma khalfahum, wa la yuhithuna bisyai'im min 'ilmihi illa bima sya'. Wasi'a kursiyyuhus-samawati wal-ardh, wa la ya'uduhu hifzhuhuma, wa huwal-'aliyyul-'azhim",
    'Allah, tidak ada sesembahan yang berhak disembah selain Dia, Yang Maha Hidup lagi terus-menerus mengurus makhluk-Nya. (QS. Al-Baqarah: 255)', 1,
    [{ label: "HR. An-Nasa'i, As-Sunan Al-Kubra 9848", grade: 'Shahih (Al-Albani)' }, { label: 'QS. Al-Baqarah 255', url: 'https://quran.com/2/255' }]],
  ['muawwidzat', 'Al-Ikhlas, Al-Falaq, An-Nas', 'قُلْ هُوَ ٱللَّهُ أَحَدٌ ۝ ٱللَّهُ ٱلصَّمَدُ ۝ لَمْ يَلِدْ وَلَمْ يُولَدْ ۝ وَلَمْ يَكُن لَّهُۥ كُفُوًا أَحَدٌۢ ۞ قُلْ أَعُوذُ بِرَبِّ ٱلْفَلَقِ ۝ مِن شَرِّ مَا خَلَقَ ۝ وَمِن شَرِّ غَاسِقٍ إِذَا وَقَبَ ۝ وَمِن شَرِّ ٱلنَّفَّٰثَٰتِ فِى ٱلْعُقَدِ ۝ وَمِن شَرِّ حَاسِدٍ إِذَا حَسَدَ ۞ قُلْ أَعُوذُ بِرَبِّ ٱلنَّاسِ ۝ مَلِكِ ٱلنَّاسِ ۝ إِلَٰهِ ٱلنَّاسِ ۝ مِن شَرِّ ٱلْوَسْوَاسِ ٱلْخَنَّاسِ ۝ ٱلَّذِى يُوَسْوِسُ فِى صُدُورِ ٱلنَّاسِ ۝ مِنَ ٱلْجِنَّةِ وَٱلنَّاسِ',
    "Qul huwallahu ahad... · Qul a'udzu birabbil-falaq... · Qul a'udzu birabbin-nas...",
    'Nabi memerintahkan membaca al-mu\'awwidzat setiap selesai sholat. Dibaca masing-masing satu kali.', 1,
    [{ label: 'HR. Abu Dawud no. 1523', grade: 'Shahih (Al-Albani)', url: 'https://sunnah.com/abudawud:1523' }]],
  ['tahlil-10', 'Tahlil 10 kali', 'لَا إِلَٰهَ إِلَّا ٱللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ ٱلْمُلْكُ وَلَهُ ٱلْحَمْدُ، يُحْيِي وَيُمِيتُ، وَهُوَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ',
    "La ilaha illallahu wahdahu la syarika lah, lahul-mulku wa lahul-hamdu, yuhyi wa yumitu, wa huwa 'ala kulli syai'in qadir",
    'Tidak ada sesembahan yang berhak disembah selain Allah semata, tiada sekutu bagi-Nya. Milik-Nya kerajaan dan pujian. Dia yang menghidupkan dan mematikan, dan Dia Maha Kuasa atas segala sesuatu.', 10,
    [{ label: 'HR. At-Tirmidzi no. 3474', grade: 'Hasan (Al-Albani)', url: 'https://sunnah.com/tirmidhi:3474' }], ['subuh', 'maghrib']],
]
export const dzikirBadaSholat: ContentItem<DzikirData>[] = BADA.map(([slug, title, arabic, latin, translation, count, sources, after], i) => ({
  id: `dzikir.bada.${slug}`,
  kind: 'dzikir' as const,
  group: 'bada-sholat',
  sort: i + 1,
  title,
  arabic,
  latin,
  translation,
  data: { count, when: 'both' as const, ...(after ? { after } : {}) },
  sources,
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
