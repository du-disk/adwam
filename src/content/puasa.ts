/**
 * Fasting texts with their sources. NOT YET CHECKED BY THE USTADZ: shown with the label
 * "belum dicek ustadz" (owner asked to show pending content now, 2026-12-18).
 * Hadith numbers follow the seed's sunnah.com style and still need a manual check.
 */
import type { FastKind, ForbidKind } from '../lib/puasa'

export interface Src { label: string; url: string; grade?: string }
export interface Fadhilah { text: string; note?: string; sources: Src[] }

const bukhari = (n: number): Src => ({ label: 'HR. Bukhari no. ' + n, url: 'https://sunnah.com/bukhari:' + n, grade: 'Shahih' })
const muslim = (n: number): Src => ({ label: 'HR. Muslim no. ' + n, url: 'https://sunnah.com/muslim:' + n, grade: 'Shahih' })
const quran = (s: number, a: number, name: string): Src => ({ label: 'QS. ' + name + ' ' + a, url: 'https://quran.com/' + s + '/' + a })

export const FADHILAH: Record<FastKind, Fadhilah> = {
  ramadhan: {
    text: '"Barangsiapa berpuasa Ramadhan karena iman dan mengharap pahala, diampuni dosanya yang telah lalu."',
    note: 'Puasa Ramadhan wajib bagi setiap muslim yang baligh, berakal, dan mampu.',
    sources: [bukhari(38), muslim(760), quran(2, 183, 'Al-Baqarah')],
  },
  senin: {
    text: 'Rasulullah ditanya tentang puasa hari Senin, beliau menjawab: "Itu hari aku dilahirkan dan hari aku diutus (diturunkan wahyu kepadaku)."',
    sources: [muslim(1162), { label: 'HR. Tirmidzi no. 747', url: 'https://sunnah.com/tirmidhi:747', grade: 'Shahih (Al-Albani)' }],
  },
  kamis: {
    text: '"Amal-amal dihadapkan (kepada Allah) pada hari Senin dan Kamis, maka aku suka amalku dihadapkan dalam keadaan aku berpuasa."',
    sources: [{ label: 'HR. Tirmidzi no. 747', url: 'https://sunnah.com/tirmidhi:747', grade: 'Shahih (Al-Albani)' }],
  },
  bidh: {
    text: '"Jika engkau berpuasa tiga hari dalam sebulan, maka berpuasalah pada hari ke-13, 14, dan 15."',
    note: 'Tanggal 13, 14, 15 bulan Hijriah.',
    sources: [{ label: 'HR. Tirmidzi no. 761', url: 'https://sunnah.com/tirmidhi:761', grade: 'Hasan (Al-Albani)' }, bukhari(1981)],
  },
  arafah: {
    text: '"Puasa hari Arafah, aku berharap kepada Allah agar menghapus dosa setahun sebelumnya dan setahun sesudahnya."',
    note: 'Tanggal 9 Dzulhijjah, bagi yang tidak sedang wukuf di Arafah.',
    sources: [muslim(1162)],
  },
  tasua: {
    text: '"Jika aku masih hidup sampai tahun depan, sungguh aku akan berpuasa pada hari kesembilan (Muharram)."',
    note: 'Tanggal 9 Muharram, mengiringi puasa Asyura.',
    sources: [muslim(1134)],
  },
  asyura: {
    text: '"Puasa hari Asyura, aku berharap kepada Allah agar menghapus dosa setahun sebelumnya."',
    note: 'Tanggal 10 Muharram.',
    sources: [muslim(1162)],
  },
  syawal: {
    text: '"Barangsiapa berpuasa Ramadhan kemudian mengikutinya dengan enam hari di bulan Syawal, maka seperti puasa setahun."',
    note: 'Enam hari setelah Idul Fitri, boleh berurutan atau terpisah.',
    sources: [muslim(1164)],
  },
}

export const FORBID: Record<ForbidKind, Fadhilah> = {
  idulfitri: { text: 'Rasulullah melarang berpuasa pada dua hari raya: Idul Fitri dan Idul Adha.', sources: [bukhari(1990), muslim(1137)] },
  iduladha: { text: 'Rasulullah melarang berpuasa pada dua hari raya: Idul Fitri dan Idul Adha.', sources: [bukhari(1990), muslim(1137)] },
  tasyrik: { text: '"Hari-hari Tasyrik adalah hari makan dan minum."', note: 'Tanggal 11, 12, 13 Dzulhijjah.', sources: [muslim(1141)] },
}

export const JUMAT: Fadhilah = {
  text: '"Janganlah salah seorang dari kalian berpuasa pada hari Jumat, kecuali ia berpuasa sehari sebelumnya atau sesudahnya."',
  sources: [bukhari(1985), muslim(1144)],
}

export const SAHUR: Fadhilah = {
  text: '"Bersahurlah, karena dalam sahur ada keberkahan." Sahur boleh sampai terbit fajar (adzan Subuh).',
  sources: [bukhari(1923), muslim(1095), quran(2, 187, 'Al-Baqarah')],
}

export const SEGERA: Fadhilah = {
  text: '"Manusia senantiasa dalam kebaikan selama mereka menyegerakan berbuka."',
  sources: [bukhari(1957), muslim(1098)],
}

export const QADHA: Fadhilah = {
  text: '"...maka (wajib mengganti) sebanyak hari yang ditinggalkan itu pada hari-hari yang lain."',
  sources: [quran(2, 184, 'Al-Baqarah')],
}

export const DOA_BERBUKA = {
  ar: 'ذَهَبَ الظَّمَأُ وَابْتَلَّتِ الْعُرُوقُ وَثَبَتَ الْأَجْرُ إِنْ شَاءَ اللَّهُ',
  lat: "Dzahabazh zhoma'u wabtallatil 'uruuqu wa tsabatal ajru in syaa Allah",
  id: 'Telah hilang rasa haus, urat-urat telah basah, dan pahala telah tetap, insya Allah.',
  note: 'Dibaca setelah berbuka. Awali makan dengan Bismillah.',
  sources: [{ label: 'HR. Abu Dawud no. 2357', url: 'https://sunnah.com/abudawud:2357', grade: 'Hasan (Al-Albani)' }] as Src[],
}

export const PUASA_REVIEW_NOTE = 'Belum dicek ustadz. Nomor hadits dan derajatnya masih perlu diperiksa.'
