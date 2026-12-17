# Rencana implementasi Adwam (MVP)

Dokumen ini menerjemahkan rencana produk dan prototype yang sudah disetujui menjadi
langkah coding. Desain acuan: prototype v9.2 (canvas "Adwam prototype").

## Stack

| Bagian | Pilihan |
| --- | --- |
| Tampilan | React 19 + Vite + TypeScript, Tailwind CSS v4, `motion` untuk animasi |
| Routing | React Router 7 |
| Data lokal (offline) | IndexedDB lewat Dexie. Semua catatan dan progres ditulis lokal dulu, lalu disinkron ke Supabase |
| Server | Supabase paket gratis: Auth (Google), Postgres + RLS, Edge Functions, pg_cron |
| PWA | `vite-plugin-pwa` (injectManifest), service worker sendiri untuk cache + Web Push |
| Jadwal sholat & kiblat | `adhan` (dihitung di HP), parameter Kemenag: Subuh 20°, Isya 18°, ihtiyat +2 menit |
| Quran | API alquran.cloud: `quran-uthmani`, `id.indonesian` (Kemenag), `quran-tajweed`, audio `ar.alafasy` per ayat. Dicache service worker setelah dibuka |
| Hosting | Cloudflare Pages / Vercel gratis |

## Prinsip konten syar'i di kode

- Semua konten agama (hadits, dzikir, doa, keutamaan, tafsir, materi tajwid, teks motivasi) ada di tabel `content_items`, bukan di kode tampilan.
- Status: `draft` -> `reviewed` -> `published`. Hanya user berperan `ustadz` yang bisa menandai `reviewed`, dan reviewer serta waktunya dicatat. Trigger database menolak `published` kalau belum direview atau tidak punya sumber.
- Setiap item wajib punya minimal satu sumber (`sources`: kitab, nomor, derajat, URL). Tampil sebagai chip yang bisa diketuk.
- Aplikasi produksi hanya menampilkan item `published`. Di mode coba (tanpa Supabase) draf tampil dengan label DRAF.
- Draf awal disusun Claude dari pengetahuan umum dan wajib dicek ustadz: nomor hadits, derajat, dan teks dzikir dari buku Ustadz Yazid bin Abdul Qadir Jawas.

## Peran

| Peran | Bisa |
| --- | --- |
| `user` | Pakai aplikasi, data pribadi sendiri |
| `ustadz` | Semua di atas + halaman Review: setujui atau kembalikan konten dengan catatan |
| `admin` | Semua di atas + tulis/ubah draf, terbitkan konten yang sudah direview, atur peran user, atur link "Traktir kopi" |

## Tahapan

1. **Fondasi**: scaffold, tema (warna tenang prototype), tab bar kaca mengambang + tombol +, layout bergulir dengan header yang menyusut, toast, bottom sheet, ikon custom. Login Google, mode coba tanpa server. Dexie + sinkron.
2. **Sholat**: jadwal 5 waktu + terbit sesuai lokasi (GPS atau kota manual), hero langit yang berubah, hitung mundur, tandai sholat wajib dan sunnah (rawatib, dhuha, witir), kiblat (kompas), penghitung dzikir ba'da sholat, dzikir pagi petang.
3. **Belajar**: kurikulum 6 tahap buatan sendiri, peta tahap, layar pelajaran (dengar contoh, rekam suara sendiri dengan MediaRecorder, putar berdampingan), kuis ringan, layar hasil, target harian dan streak yang tidak menghukum.
4. **Quran**: daftar 114 surat, baca surat (Arab, terjemahan, latin opsional, tajwid berwarna + penjelasan, tafsir dari konten yang sudah direview), audio per ayat, tandai terakhir dibaca, progres khatam.
5. **Catatan**: sedekah (kategori, kalender, sembunyikan nominal, target bulanan) dan tabungan kurban (pilih hewan, target, rencana setoran per bulan, toples progres). Hanya catatan pribadi.
6. **Profil**: akun, target belajar, jam pengingat ngaji, lokasi, gaya mushaf, ukuran huruf, latin, tema, lencana, Traktir kopi (URL dari `app_config`).
7. **Ustadz & admin**: halaman review konten dan pengaturan aplikasi.
8. **Pengingat**: simpan Web Push subscription; Edge Function `send-reminders` dipanggil pg_cron tiap menit, menghitung jadwal sholat tiap user dan jam ngaji, lalu kirim push. Di Beranda juga ada pengingat di dalam aplikasi.
9. **Onboarding**: sambutan, login, tujuan, posisi awal, target + jam ngaji, lokasi, panduan "Tambahkan ke Layar Utama" + izin notifikasi.

## Yang masih perlu dari Dudi / ustadz

- Ustadz reviewer (akun Google-nya untuk diberi peran `ustadz`).
- Teks lengkap dzikir pagi petang dari buku Ustadz Yazid.
- Rekaman audio contoh pelajaran (huruf, harakat, kata).
- Link Saweria/Trakteer.
- Proyek Supabase gratis + Google OAuth client (langkah di README).
- Lisensi font LPMQ Isep Misbah (gaya mushaf Indonesia) belum dibundel; sementara pakai Amiri Quran.
