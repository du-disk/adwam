"""Turn the prototype template's hard-coded sample text into data holes.
Run once on src/proto/template.html (kept for reference in git history)."""
import re, sys
p = sys.argv[1]
t = open(p, encoding='utf-8').read()

def rep(old, new, count=1, must=True):
    global t
    n = t.count(old)
    if must and n == 0:
        sys.exit('not found: ' + old[:80])
    if count and n != count:
        sys.exit(f'expected {count} got {n}: {old[:80]}')
    t = t.replace(old, new)

# --- source chips: runs of static <a class="src"> become a loop over sources
A = re.compile(r'(<a href="(https://[^"{}]+)" target="_blank" rel="noopener noreferrer" onClick="\{\{stopProp\}\}" class="src"[^>]*>)(<svg.*?</svg>)([^<]+)(<span[^>]*>[^<]*</span>)?(<svg.*?</svg>)</a>')
KEY = {'bukhari:6464': 'adw', 'bukhari:4937': 'terb', 'bukhari:5013': 'fad', 'muslim:2588': 'sed', 'muslim:597': 'bada'}
GRADE = '<span style="font-size: 11px; font-weight: 800; padding: 2px 7px; border-radius: 99px; background: #E4F1EB; color: #0A4536">{{c.grade}}</span>'
def run_sub(m):
    first = A.match(m.group(0))
    url = first.group(2)
    key = next((v for k, v in KEY.items() if url.endswith(k)), None)
    if key is None:
        return m.group(0)
    open_tag = first.group(1).replace('href="' + url + '"', 'href="{{c.url}}"')
    label = '{{c.short}}' if key == 'adw' else '{{c.label}}'
    grade = '' if key == 'adw' else '<sc-if value="{{c.grade}}">' + GRADE + '</sc-if>'
    return f'<sc-for list="{{{{src.{key}}}}}" as="c">{open_tag}{first.group(3)}{label}{grade}{first.group(6)}</a></sc-for>'
t = re.sub(r'(?:' + A.pattern + r')+', run_sub, t)

# --- Home
rep('>Selamat siang · 26 Jumadil Akhir<', '>{{greetTop}}<')
rep(">Assalamu'alaikum, Dudi<", ">Assalamu'alaikum, {{firstName}}<")
t = re.sub(r'(aria-label="Buka profil"[^>]*>)D<', r'\1{{initial}}<', t, count=1)
rep('<span class="ar"', '<span class="ar"', count=0)
t = re.sub(r'(data-se-src="lesson".*?<span class="ar"[^>]*>)ا(</span>)', r'\1{{lessonGlyph}}\2', t, count=1, flags=re.S)
rep('>LANJUT BELAJAR · TAHAP 1<', '>LANJUT BELAJAR · TAHAP {{curTahap}}<')
rep('>Alif, Ba, Ta<', '>{{lessonTitle}}<')
rep('>6 menit</span>', '>{{lessonMin}} menit</span>')
rep('>"Amalan yang paling dicintai Allah adalah yang paling kontinu, walaupun sedikit."<', '>{{txt.adw}}<')
rep('>± 10 halaman/hari sampai Ramadhan<', '>{{khatamHint}}<')
# --- Belajar
rep('>Tahap 1 · Huruf hijaiyah<', '>Tahap {{curTahap}} · {{curTahapName}}<')
rep('{{tahap1}}% tahap ini · lanjut 6 menit lagi', '{{tahap1}}% tahap ini · {{tahapHint}}')
rep('>Ramadhan ± 8 Feb<', '>{{ramLabel}}<')
rep('>Mei 2027<', '>{{endLabel}}<')
rep('>Huruf {{stepNo}} dari 3<', '>{{stepWord}} {{stepNo}} dari {{stepTotal}}<')
rep('>Kenali huruf {{letter.name}}<', '>{{learnTitle}}<')
rep('>Kuis {{qNo}} dari 3<', '>Kuis {{qNo}} dari {{qTotal}}<')
rep('>Mana huruf {{qTarget}}?<', '>{{quizQ}}<')
t = re.sub(r'>3(</div><div[^>]*>)huruf baru<', r'>{{unitsN}}\1{{unitsLabel}}<', t, count=1)
rep('>5:42<', '>{{lessonTime}}<')
rep('>Progres Tahap 1<', '>Progres Tahap {{curTahap}}<')
rep('Istiqamah {{streak}} hari. Besok: harakat fathah.', 'Istiqamah {{streak}} hari. {{tomorrowText}}')
rep('>Orang yang membaca Al-Quran dengan terbata-bata dan merasa kesulitan mendapat dua pahala.<', '>{{txt.terb}}<')
rep('>Lanjut baca Al-Ikhlas<', '>{{resultCta}}<')
# --- Quran list
rep('>6 hari<', '>{{tilawahDays}} hari<')
rep('>± 10<', '>{{pagesPerDay}}<')
rep('Lanjut Al-Ikhlas · ayat {{nextAyat}}', 'Lanjut {{lastSurahName}} · ayat {{nextAyat}}')
# --- Surah reader
rep('>ٱلْإِخْلَاص<', '>{{surahAr}}<')
t = re.sub(r'(<div data-se="surah".*?>)Al-Ikhlas(</div>)', r'\1{{surahName}}\2', t, count=1, flags=re.S)
rep('>Surat ke-112 · Makkiyah · 4 ayat<', '>{{surahMeta}}<')
rep('>{{w.t}}</button>', '><sc-for list="{{w.segs}}" as="sg"><span style="color: {{sg.c}}">{{sg.t}}</span></sc-for></button>')
rep('>Surat Al-Ikhlas setara dengan sepertiga Al-Quran.<', '>{{txt.fad}}<')
rep(">Tafsir di prototype adalah ringkasan contoh. Versi asli diambil dari kitab tafsir terjemahan yang sudah divalidasi ustadz (misal Tafsir Ibnu Katsir atau As-Sa'di).<", '>{{tafsirNote}}<')
rep('>Al-Ikhlas · {{playerText}}<', '>{{surahName}} · {{playerText}}<')
rep('>Al-Ikhlas selesai<', '>{{surahName}} selesai<')
rep('>{{readCount}}/4<', '>{{readCount}}/{{surahAyat}}<')
# --- Sholat
rep('>Jakarta · jadwal contoh<', '>{{placeSub}}<')
t = re.sub(r'>Ashar (<span[^>]*>)15:12(</span>)', r'>{{nextName}} \1{{nextTime}}\2', t, count=1)
t = t.replace('>295°<', '>{{qiblaDeg}}°<').replace('>295° dari utara<', '>{{qiblaDeg}}° dari utara<').replace('rotate(295 132 132)', 'rotate({{qiblaDeg}} 132 132)')
rep(">Jakarta · 295° dari utara · ±7.900 km ke Ka'bah<", '>{{qiblaLine}}<')
rep('Simulasi arah HP: {{heading}}°', '{{headingLabel}}')
rep('>Arahkan ke kiblat<', '>{{compassBtn}}<')
rep('>Di aplikasi asli, arah dibaca dari kompas HP. Jauhkan HP dari benda logam agar akurat.<', '>{{compassNote}}<')
t = re.sub(r'Di prototype ini baru 6 dzikir sebagai contoh\. Teks lengkap dan urutannya disalin dari buku setelah dicek ustadz\.', '{{ppNote}}', t, count=1)
rep('>Tasbih 33, tahmid 33, takbir 33, lalu ditutup tahlil sehingga genap 100.<', '>{{txt.bada}}<')
# --- Profil
rep('>Dudi Iskandar<', '>{{fullName}}<')
rep('>Akun Google · bergabung Desember 2026<', '>{{accountLine}}<')
t = t.replace('>D<', '>{{initial}}<')
t = re.sub(r'(>Lokasi</span><span[^>]*>)Jakarta<', r'\1{{placeName}}<', t, count=1)
rep('>Adwam · prototype v9<', '>Adwam · versi {{version}}<')
# --- Catatan
rep('>DESEMBER 2026<', '>{{monthLabel}}<')
rep('>Idul Adha 1448 H · ± 16 Mei 2027<', '>{{eidLabel}}<')
rep('>"Sedekah tidak akan mengurangi harta."<', '>{{txt.sed}}<')

open(p, 'w', encoding='utf-8').write(t)
print('ok', t.count('{{src.'))
