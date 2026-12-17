# Adwam

> أَحَبُّ الْأَعْمَالِ إِلَى اللَّهِ أَدْوَمُهَا وَإِنْ قَلَّ

Aplikasi web (PWA) untuk orang dewasa yang ingin belajar baca Quran dari nol dan menjaga ibadah harian: pelajaran 5–10 menit, jadwal dan pengingat sholat, kiblat, dzikir, Quran dengan audio dan tajwid, catatan sedekah, dan tabungan kurban.

Rencana teknis: [docs/IMPLEMENTATION_PLAN.md](docs/IMPLEMENTATION_PLAN.md).

## Menjalankan

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # unit test (jadwal sholat, tajwid, streak, kurban, hijriah)
npm run build
```

Tanpa file `.env`, aplikasi berjalan dalam **mode coba**: login cukup satu ketukan, data hanya di HP, dan konten draf tampil dengan label "DRAF · BELUM DIREVIEW". Di Profil ada pilihan untuk melihat aplikasi sebagai ustadz atau admin.

## Konten agama dan review ustadz

Semua teks agama (hadits, ayat pilihan, dzikir, keterangan sholat sunnah, tajwid, tafsir, pelajaran) ada di tabel `content_items`, bukan di kode tampilan.

1. Draf awal ada di `src/content/seed/` dan diubah jadi `supabase/seed.sql` dengan `npm run seed:sql`. Semua berstatus `draft`.
2. Ustadz membuka **Profil → Review konten**, memeriksa teks, sumber, dan derajat, lalu **Setujui** atau **Kembalikan** dengan catatan.
3. Admin **Terbitkan** item yang sudah disetujui. Mengubah teks membuat item kembali ke draf.
4. Aplikasi hanya menampilkan item `published`. Aturan ini dijaga RLS dan trigger di database, bukan hanya di aplikasi.

Draf disusun dari pengetahuan umum dan **wajib dicek**: nomor hadits, derajat, teks dzikir pagi petang (dari buku Ustadz Yazid bin Abdul Qadir Jawas), dan materi pelajaran.

## Menyambungkan Supabase (gratis)

1. Buat proyek di supabase.com. Salin URL dan anon key ke `.env` (lihat `.env.example`).
2. Jalankan migrasi: `supabase db push` (atau tempel isi `supabase/migrations/*.sql` lalu `supabase/seed.sql` di SQL Editor).
3. Google login: buat OAuth Client (Web) di Google Cloud Console, redirect URI `https://<project>.supabase.co/auth/v1/callback`. Masukkan client ID dan secret di Supabase → Authentication → Providers → Google. Tambahkan domain aplikasi di Authentication → URL Configuration.
4. Jadikan diri sendiri admin setelah login pertama:
   ```sql
   update public.profiles set role = 'admin' where id = (select id from auth.users where email = '<email>');
   ```
   Peran ustadz bisa diberikan dari halaman Admin di aplikasi.
5. Pengingat (Web Push):
   ```bash
   npx web-push generate-vapid-keys
   supabase secrets set VAPID_PUBLIC_KEY=... VAPID_PRIVATE_KEY=... VAPID_SUBJECT=mailto:...
   supabase functions deploy send-reminders --no-verify-jwt
   ```
   Simpan `project_url` dan `service_role_key` di Vault (lihat komentar di `supabase/migrations/20261217000100_cron.sql`), lalu jalankan migrasi cron. Isi `VITE_VAPID_PUBLIC_KEY` dengan public key.
   Di iPhone, notifikasi hanya jalan untuk aplikasi yang sudah ditambahkan ke Layar Utama (iOS 16.4+).
6. Link **Traktir kopi** diatur admin di halaman Admin (tabel `app_config`).

## Hosting

Cloudflare Pages atau Vercel paket gratis: build command `npm run build`, output `dist`. Atur SPA fallback ke `index.html`.

## Sumber data

- Teks Quran: Tanzil (lewat api.alquran.cloud), terjemahan Kemenag RI, audio Mishary Rasyid Al-Afasy. Lisensi tiap sumber perlu dicek ulang sebelum rilis publik.
- Jadwal sholat: pustaka `adhan`, parameter Kemenag (Subuh 20°, Isya 18°, ihtiyat 2 menit). Cocokkan dengan jadwal resmi Kemenag.
- Tanggal hijriah dan Idul Adha: kalender Umm al-Qura bawaan browser, bisa berbeda sehari dari keputusan sidang isbat.

## Belum dikerjakan

- Audio contoh pelajaran (perlu rekaman ustadz/qari). Kolom `audio` per unit pelajaran sudah disiapkan.
- Font mushaf standar Indonesia (LPMQ Isep Misbah); sementara memakai Amiri Quran.
- Transliterasi latin masih gaya Inggris dari alquran.cloud.
- Tafsir ringkas per ayat: menunggu teks yang dipilih dan disetujui ustadz.
- Mode persiapan Ramadhan, koreksi bacaan otomatis, versi Play Store/App Store (Capacitor).
