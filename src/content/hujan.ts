/** Doa-doa seputar hujan, ditampilkan di Beranda saat cuaca hujan. BELUM dicek ustadz. */
export interface DoaHujan { key: string; title: string; ar: string; lat: string; id: string; sources: { label: string; grade?: string; url?: string }[] }

export const DOA_HUJAN: Record<'turun' | 'lebat' | 'petir' | 'reda', DoaHujan> = {
  turun: {
    key: 'turun', title: 'Saat hujan turun',
    ar: 'اللَّهُمَّ صَيِّبًا نَافِعًا',
    lat: "Allahumma shayyiban nafi'a",
    id: 'Ya Allah, jadikanlah hujan ini hujan yang bermanfaat.',
    sources: [{ label: 'HR. Al-Bukhari no. 1032', grade: 'Shahih', url: 'https://sunnah.com/bukhari:1032' }],
  },
  lebat: {
    key: 'lebat', title: 'Saat hujan terlalu lebat',
    ar: 'اللَّهُمَّ حَوَالَيْنَا وَلَا عَلَيْنَا، اللَّهُمَّ عَلَى الْآكَامِ وَالظِّرَابِ وَبُطُونِ الْأَوْدِيَةِ وَمَنَابِتِ الشَّجَرِ',
    lat: "Allahumma hawalaina wa la 'alaina. Allahumma 'alal-akami wazh-zhirabi wa buthunil-audiyati wa manabitisy-syajar",
    id: 'Ya Allah, turunkanlah di sekitar kami, jangan di atas kami. Ya Allah, turunkanlah di dataran tinggi, bukit-bukit, lembah-lembah, dan tempat tumbuhnya pepohonan.',
    sources: [{ label: 'HR. Al-Bukhari no. 1013', grade: 'Shahih', url: 'https://sunnah.com/bukhari:1013' }, { label: 'HR. Muslim no. 897', grade: 'Shahih', url: 'https://sunnah.com/muslim:897' }],
  },
  petir: {
    key: 'petir', title: 'Saat mendengar petir',
    ar: 'سُبْحَانَ الَّذِي يُسَبِّحُ الرَّعْدُ بِحَمْدِهِ وَالْمَلَائِكَةُ مِنْ خِيفَتِهِ',
    lat: "Subhanalladzi yusabbihur-ra'du bihamdihi wal-mala'ikatu min khifatih",
    id: 'Maha Suci Allah yang guruh bertasbih dengan memuji-Nya, demikian pula para malaikat karena takut kepada-Nya.',
    sources: [{ label: "Atsar Abdullah bin Az-Zubair, Al-Muwaththa' Malik", grade: 'Sanad shahih (Al-Albani)' }],
  },
  reda: {
    key: 'reda', title: 'Setelah hujan',
    ar: 'مُطِرْنَا بِفَضْلِ اللَّهِ وَرَحْمَتِهِ',
    lat: "Muthirna bifadhlillahi wa rahmatih",
    id: 'Kami diberi hujan karena karunia dan rahmat Allah.',
    sources: [{ label: 'HR. Al-Bukhari no. 846', grade: 'Shahih', url: 'https://sunnah.com/bukhari:846' }, { label: 'HR. Muslim no. 71', grade: 'Shahih', url: 'https://sunnah.com/muslim:71' }],
  },
}
