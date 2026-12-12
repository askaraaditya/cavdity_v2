# Panduan Deploy Gratis — Cavdity Visual Portfolio

Rekomendasi: **Vercel**. Alasannya bukan sekadar "gratis", tapi karena Vercel
dibuat oleh tim yang sama yang membangun Next.js — jadi App Router, API routes
(`/api/contact`), image optimization, dan `sitemap.ts`/`robots.ts` otomatis
berjalan tanpa konfigurasi tambahan. Netlify/Cloudflare Pages bisa juga, tapi
butuh adapter tambahan untuk fitur Next.js yang dipakai di sini.

Biaya: **Rp0**. Vercel Hobby plan gratis selamanya untuk proyek personal,
termasuk HTTPS otomatis, domain `.vercel.app` gratis, dan bandwidth yang lebih
dari cukup untuk portfolio.

---

## Langkah 1 — Push project ke GitHub

Kalau belum punya repo:

```bash
cd cavdity-portfolio
git init
git add .
git commit -m "Initial commit — Cavdity Visual portfolio"
```

Buat repo baru di https://github.com/new (public atau private, sama-sama
gratis), lalu:

```bash
git remote add origin https://github.com/USERNAME/NAMA-REPO.git
git branch -M main
git push -u origin main
```

`node_modules` dan `.next` tidak ikut ter-push — sudah diabaikan lewat
`.gitignore` yang sudah ada di project ini.

---

## Langkah 2 — Daftar & hubungkan ke Vercel

1. Buka https://vercel.com/signup, daftar pakai akun GitHub kamu (gratis, tidak
   perlu kartu kredit untuk Hobby plan).
2. Setelah masuk dashboard, klik **Add New → Project**.
3. Pilih repo `cavdity-portfolio` dari daftar. Vercel otomatis mendeteksi ini
   project Next.js — biarkan semua pengaturan default (build command
   `next build`, output otomatis).

---

## Langkah 3 — Environment variables (WAJIB, bukan opsional lagi)

Sejak Admin CMS ditambahkan, project ini butuh database yang bisa
diakses **saat build**, bukan cuma saat runtime. Next.js menjalankan
setiap halaman sekali saat proses build untuk mengecek error, termasuk
halaman admin yang membaca database. Kalau `DATABASE_URL` belum diset
sebelum klik Deploy, build akan gagal.

Sebelum klik Deploy, di halaman setup Vercel buka bagian
**Environment Variables**, tambahkan:

| Name | Value | Wajib? |
|---|---|---|
| `DATABASE_URL` | Connection string dari Neon/Supabase (lihat langkah 3a) | Wajib |
| `AUTH_SECRET` | Hasil dari `openssl rand -base64 32` (minimal 32 karakter). Jangan diganti setelah dipakai; lihat "Keamanan akun admin" di bawah | Wajib |
| `AUTH_URL` | Alamat publik situs dengan `https://`, misalnya `https://domain-kamu`. Dengan ini cookie sesi ditandai `Secure`; halaman `/admin/security` memeriksanya | Sangat disarankan |
| `RESEND_API_KEY` | API key dari Resend | Opsional |
| `CONTACT_TO_EMAIL` | Email tujuan form kontak | Opsional |
| `CLOUDINARY_CLOUD_NAME` | Dari dashboard Cloudinary (cloudinary.com, gratis) | Opsional — tanpa ini, upload foto/video proyek, foto testimonial dan foto profil menampilkan pesan "belum dikonfigurasi" (situs tetap jalan, pakai avatar inisial) |
| `CLOUDINARY_API_KEY` | Dari dashboard Cloudinary | Opsional |
| `CLOUDINARY_API_SECRET` | Dari dashboard Cloudinary | Opsional |

### Langkah 3a — Setup database gratis (lakukan SEBELUM klik Deploy)

Urutannya penting: build Vercel akan gagal kalau tabel database belum
ada, sama seperti kalau database-nya belum bisa diakses sama sekali.
Jadi migrasi harus jalan duluan, baru deploy.

**Penting — Supabase/Neon biasanya kasih 2 connection string berbeda.**
Pahami bedanya, karena salah pakai menyebabkan error login di `/admin`:

| Jenis | Kapan dipakai | Contoh ciri |
|---|---|---|
| **Direct connection** | `npm run db:migrate` dari komputer kamu | Port `5432`, tidak ada kata "pooler"/"pgbouncer" |
| **Transaction pooler** | `DATABASE_URL` di Vercel (env variable aplikasi) | Port `6543` (Supabase) atau ada kata "pooler" di hostname |

Project ini sudah dikonfigurasi untuk kompatibel dengan transaction
pooler (`prepare: false` di `src/db/client.ts`), jadi pakai pooler untuk
`DATABASE_URL` di Vercel itu benar dan disarankan (lebih cocok untuk
serverless). Yang penting: kalau migrasi (`db:migrate`) gagal atau
aneh, coba pakai direct connection string dulu untuk migrasi saja,
baru pakai pooler untuk `DATABASE_URL` production di Vercel.

1. Daftar gratis di [neon.tech](https://neon.tech) (atau
   [supabase.com](https://supabase.com), sama-sama punya free tier yang
   cukup untuk portfolio).
2. Buat project baru, salin connection string yang diberikan (biasanya
   diawali `postgresql://`).
3. Di komputer kamu, buka folder project, isi `.env.local` dengan
   `DATABASE_URL` yang SAMA dengan connection string tadi, lalu jalankan:

   ```bash
   npm run db:migrate
   npm run db:seed
   ```

   `db:migrate` menjalankan semua migrasi yang belum pernah jalan
   (0000 sampai 0013). Kalau database production kamu sudah dibuat dari
   versi lama, perintah yang sama hanya menambah yang kurang, tanpa
   menghapus data yang ada. Yang terbaru, `0013_account_security`,
   menambah tabel `admin_sessions` (perangkat yang sedang masuk) dan
   `security_events` (log aktivitas akun) serta kolom 2FA dan
   `password_changed_at` pada tabel `users`. Pakai **direct connection
   string** untuk langkah ini.

   `db:seed` membuat akun admin pertama dan konten dasar. Ia tidak lagi
   membuat proyek contoh: bagian proyek di situs publik tampil kosong
   dengan pesan yang rapi sampai kamu menambah karya asli di
   `/admin/projects`. Proyek contoh hanya dibuat bila kamu memberi
   `SEED_EXAMPLE_PROJECTS=true` (hanya untuk lingkungan pengembangan).
   `ADMIN_SEED_PASSWORD` harus lolos aturan password (minimal 12
   karakter, tidak umum, tidak memuat email atau nama); seed menolak
   password yang lemah.

   Ini membuat semua tabel dan akun admin pertama kamu langsung di
   database production (bukan database lokal), sebelum Vercel pernah
   mencoba build sama sekali.
4. Baru setelah itu, tempel `DATABASE_URL` yang sama sebagai environment
   variable di Vercel (langkah 3 di atas), lalu lanjut ke Langkah 4
   (Deploy).

## Langkah 3b — Environment variables lama (email, tetap opsional)

Supaya form kontak benar-benar mengirim email ke inbox kamu (bukan cuma
tercatat di server log):

1. Daftar gratis di https://resend.com (free tier: 3.000 email/bulan, lebih
   dari cukup untuk form kontak portfolio).
2. Ambil API key dari dashboard Resend.
3. Di halaman setup Vercel (sebelum klik Deploy), buka bagian
   **Environment Variables**, tambahkan:

   | Name | Value |
   |---|---|
   | `RESEND_API_KEY` | API key dari Resend |
   | `CONTACT_TO_EMAIL` | Email kamu, misalnya `nama@domain.com` |

   Kalau langkah ini dilewati, website tetap jalan 100% normal — form kontak
   tetap validasi dan menampilkan "Message sent" ke pengunjung, hanya saja
   pesannya masuk ke log server (bisa dilihat di tab **Logs** dashboard
   Vercel), bukan ke email kamu.

---

## Langkah 4 — Deploy

Klik **Deploy**. Proses build (`npm install` + `npm run build`) berjalan
otomatis di server Vercel, biasanya selesai 1–3 menit. Setelah selesai, kamu
dapat URL gratis seperti:

```
https://cavdity-portfolio.vercel.app
```

Website sudah live dan bisa diakses siapa saja dari sini.

---

## Langkah 5 — Custom domain (opsional, tetap bisa gratis)

- Kalau sudah punya domain sendiri (misalnya `cavdity.dev`): buka
  **Project Settings → Domains** di Vercel, masukkan domain kamu, lalu ikuti
  instruksi untuk update DNS record di penyedia domain kamu (biasanya cukup
  menambahkan 1 record `CNAME`). Vercel otomatis mengurus HTTPS/SSL gratis.
- Kalau belum punya domain dan mau yang benar-benar gratis: subdomain
  `.vercel.app` bawaan sudah cukup profesional untuk portfolio, tidak perlu
  beli domain sama sekali.

Kalau nanti beli domain baru, update juga `url` di
`src/lib/site-config.ts` ke domain baru itu — dipakai untuk metadata SEO,
sitemap, dan JSON-LD.

---

## Setelah deploy — checklist verifikasi cepat

Buka website yang sudah live, lalu cek:

- [ ] Semua section muncul (Hero, About, Skills, Experience, Projects, Contact)
- [ ] Toggle dark/light/system di navbar berfungsi
- [ ] Menu mobile (hamburger) berfungsi di layar kecil
- [ ] Klik tiap ikon di Social Dock — pastikan mengarah ke akun yang benar
- [ ] Isi form kontak dengan data asli, submit, cek apakah masuk ke email
      (kalau sudah setel Resend) atau ke tab **Logs** Vercel (kalau belum)
- [ ] Buka `/sitemap.xml` dan `/robots.txt` di URL live — harus tampil tanpa
      error, dan `/robots.txt` harus berisi `Disallow: /admin`
- [ ] Buka `/admin/login` di URL live, login dengan akun dari
      `ADMIN_SEED_EMAIL`/`ADMIN_SEED_PASSWORD`, pastikan bisa masuk dan
      melihat data Skills yang sudah di-seed
- [ ] Bagian proyek di situs publik kosong sampai kamu menambah karya
      asli lewat `/admin/projects`; tambahkan karya nyata sebelum situs
      dibagikan. Bila basis data kamu dibuat dari versi lama atau dengan
      `SEED_EXAMPLE_PROJECTS=true`, ganti proyek contoh itu; proyek contoh
      bukan karya nyata dan tidak boleh tampil di situs publik
- [ ] Alamat email admin berbeda dari email kontak publik (halaman
      `/admin/security` menandainya bila sama). Setelah akun admin ada,
      hapus `ADMIN_SEED_PASSWORD` dari lingkungan
- [ ] Buka `/admin/security` sekali setelah masuk: ganti password dari
      sana, nyalakan masuk dua langkah (2FA) dan simpan kode pemulihan di
      tempat aman, lalu pastikan semua butir di daftar periksa berstatus
      baik

Hal-hal berikut **belum bisa saya uji dari lingkungan pengembangan**
(tidak ada akun Cloudinary, tidak ada HTTPS, tidak ada pooler asli),
jadi cek sendiri sekali setelah deploy:

- [ ] Login di `/admin` berhasil di URL live (ini membuktikan
      `prepare: false` bekerja dengan connection string pooler kamu)
- [ ] Setelah isi tiga variabel `CLOUDINARY_*`: upload satu foto
      thumbnail dan satu video di `/admin/projects/new`, lalu pastikan
      keduanya tampil di kartu proyek di homepage dengan rasio yang benar
- [ ] Upload foto profil di `/admin/profile`, pastikan muncul di Hero
- [ ] Tambah satu skill di `/admin/skills` — tombolnya harus kembali dari
      "Adding" dalam beberapa detik (masalah ini ada di Next 16.2.12 dan
      hilang di 16.4.3 pada tes lokal, belum teramati di Vercel)
- [ ] Di DevTools > Application > Cookies, cookie sesi (di HTTPS namanya
      `__Secure-authjs.session-token`) harus bertanda `HttpOnly` dan
      `Secure` (tanda `Secure` hanya bisa diverifikasi lewat HTTPS)
- [ ] Respons halaman utama membawa `Strict-Transport-Security` dan
      `Permissions-Policy` (DevTools > Network > klik dokumen > Headers)

---

## Deploy lewat Vercel Drop dan Supabase (tanpa GitHub)

Jalur ini dipakai untuk rilis 2026-12-11. Urutannya:

1. Database: project Supabase dibuat dan diisi (skema, 14 migrasi, konten awal). Lihat bagian "Database Supabase di production" di bawah.
2. Ekstrak ZIP rilis, lalu seret folder `cavdity-portfolio` ke Vercel Drop. Build pertama boleh gagal karena environment belum diisi.
3. Di Vercel, buka Project, Settings, Environment Variables, lalu isi `DATABASE_URL` (connection string Transaction pooler dari Supabase, port `6543`) dan `AUTH_SECRET` (acak, minimal 32 karakter) sebagai variabel bertipe Sensitive. Isi juga `AUTH_URL` dan `NEXT_PUBLIC_SITE_URL` dengan alamat `https://` situs Anda.
4. Jalankan Redeploy dari deployment terakhir. Variabel baru hanya terbaca oleh build yang dibuat setelah variabel itu disimpan.

`NEXT_PUBLIC_SITE_URL` ikut tertanam saat build, jadi harus sudah diisi sebelum build terakhir.

## Database Supabase di production

- Skema dan konten awal diterapkan dari database lokal bersih yang dibuat dengan `npm run db:migrate` dan `npm run db:seed`. Tabel migrasi Drizzle (`drizzle.__drizzle_migrations`) ikut terisi 14 baris, jadi `npm run db:migrate` berikutnya hanya menjalankan migrasi yang benar-benar baru.
- Semua tabel di schema `public` memakai Row Level Security tanpa policy, dan hak `anon` dan `authenticated` dicabut. Artinya Data API Supabase (REST dan GraphQL) tidak bisa membaca atau menulis apa pun, termasuk tabel `users`. Aplikasi memakai koneksi server lewat `DATABASE_URL`, yang tidak terkena RLS.
- Setelah menambah tabel lewat migrasi baru, aktifkan juga RLS pada tabel itu (`ALTER TABLE public.<nama> ENABLE ROW LEVEL SECURITY;`) dan periksa halaman Advisors di dashboard Supabase.
- Seed tidak membuat proyek contoh. Situs publik kosong sampai Anda menambah proyek di `/admin/projects`.
- Akun admin pertama dibuat langsung di database dengan password sementara. Ganti password dan aktifkan login dua langkah di `/admin/security` sebelum hal lain.

## Menjaga project Supabase gratis tetap aktif

Plan gratis Supabase menjeda project yang tidak punya aktivitas selama 7 hari. Saat dijeda, situs publik ikut error karena halamannya membaca database, sampai project dipulihkan dari dashboard Supabase.

`vercel.json` berisi satu cron harian (03:00 UTC) yang memanggil `/api/site-version`. Route itu sudah publik, memang dipakai LiveSync, dan menjalankan satu query ke database, jadi koneksi nyata terjadi setiap hari tanpa perlu pengunjung.

- Cron hanya berjalan pada deployment production. Di plan Hobby waktunya bisa bergeser sampai satu jam.
- Ini mengurangi risiko, bukan jaminan. Supabase tidak menerbitkan definisi pasti dari "aktivitas". Setelah deploy, periksa di Vercel (Project, Settings, Cron Jobs) bahwa jadwalnya terdaftar, dan lihat log setelah run pertama.
- Jika project tetap dijeda: dashboard Supabase, tombol Restore project. Satu-satunya jaminan penuh adalah plan Pro Supabase.

## Keamanan akun admin

Semua pengaturan akun ada di `/admin/security` (tidak ada di menu publik).

- **Ganti password**: minimal 12 karakter, maksimal 72 byte, tidak boleh
  umum, tidak boleh memuat email atau nama kamu. Mengganti password
  mengeluarkan semua perangkat lain.
- **Masuk dua langkah (2FA)**: aplikasi authenticator (kode 6 digit TOTP,
  RFC 6238). Tidak ada kode QR; halaman menampilkan kunci rahasia dan
  tautan `otpauth` sebagai teks untuk dimasukkan ke aplikasi. Saat
  dinyalakan, halaman menampilkan 8 kode pemulihan sekali pakai **satu
  kali saja**; simpan di tempat aman.
- **Perangkat yang sedang masuk**: tiap login membuat satu sesi yang bisa
  dikeluarkan dari daftar. Sesi berlaku maksimal 7 hari. Cabut sesi
  berlaku seketika, bukan menunggu token habis.
- **Log aktivitas**: login, login gagal, logout, ganti password, 2FA,
  kode pemulihan terpakai, dan pencabutan sesi (15 terbaru ditampilkan).
- **Daftar periksa**: kunci rahasia cukup panjang, alamat `AUTH_URL`
  memakai https, email admin berbeda dari email kontak publik, 2FA
  menyala, password sudah diganti.

Batas percobaan: 10 percobaan login per email dan alamat per 15 menit,
40 per alamat, 60 per email, dan 5 kode authenticator salah per akun per
15 menit. Batas ini disimpan di memori proses, jadi di hosting serverless
dengan beberapa instance setiap instance menghitung sendiri; anggap ini
perlambatan serangan, bukan jaminan mutlak.

**Lupa password atau kehilangan ponsel (tanpa kode pemulihan)**: dari
komputer yang bisa menjangkau database production (`DATABASE_URL` di
`.env.local`), jalankan

```bash
npm run admin:reset-password -- --email alamat@kamu.com
npm run admin:reset-password -- --email alamat@kamu.com --disable-two-step
```

Perintah meminta password baru tanpa menampilkannya (atau membacanya dari
`ADMIN_NEW_PASSWORD`), menolak password lemah, mengeluarkan semua perangkat,
dan mencatat kejadian di log aktivitas. Opsi `--disable-two-step` juga
mematikan 2FA dan menghapus kode pemulihan; nyalakan lagi dari
`/admin/security`. Belum ada fitur lupa password lewat email.

**Jangan ganti `AUTH_SECRET` tanpa alasan.** Mengganti nilainya
mengeluarkan semua admin, dan kode authenticator berhenti bekerja karena
kunci 2FA yang tersimpan tidak bisa dibuka lagi; kode pemulihan tetap
bekerja, dan perintah reset di atas dengan `--disable-two-step` adalah
jalan masuk terakhir.

**Setelah memperbarui dari versi sebelumnya**: token login lama tidak lagi
berlaku (sesi sekarang tercatat di database), jadi semua admin harus
masuk sekali lagi.

---

## Update konten setelah deploy

Ada dua cara berbeda tergantung jenis kontennya:

- **Projects dan Skills**: diedit langsung dari `/admin` di website yang
  sudah live (login dengan akun dari `ADMIN_SEED_EMAIL`). Perubahan
  langsung tampil di halaman publik begitu disimpan, tidak perlu deploy
  ulang sama sekali.
- **Teks, kontak, pengalaman, pendidikan dan lainnya**: semua teks situs
  (judul, deskripsi, tombol, nomor WhatsApp dan email kontak, teks SEO)
  diubah dari `/admin/content`; pengalaman dan pendidikan dari
  `/admin/experience`; layanan, harga, proses dan FAQ dari halaman admin
  masing-masing; tampilan dan template dari `/admin/appearance` dan
  `/admin/templates`. Semuanya tampil begitu disimpan. `site-config.ts`
  hanya nilai awal untuk apa yang belum diisi di admin; mengubahnya tidak
  diperlukan untuk konten sehari-hari.

---

## Verifikasi rilis di komputer sendiri (sebelum deploy)

Arsip rilis (`cavdity-portfolio-production.zip`) tidak berisi `.env`,
`node_modules`, `.next` maupun hasil tes. Dari folder hasil ekstrak:

```bash
npm ci
cp .env.example .env.local   # isi DATABASE_URL, AUTH_SECRET, dan variabel lain yang dibutuhkan
npm run build
npm run quality-gate         # semua langkah; tiap langkah PASSED, FAILED atau NOT TESTED
npm run quality-report       # menulis QUALITY-REPORT.md dari quality-report/gate-report.json
```

Aturan vonisnya satu: **PRODUCTION READY** hanya bila setiap langkah wajib
berstatus PASSED. Langkah wajib yang FAILED atau NOT TESTED membuat vonisnya
**NOT PRODUCTION READY**. Firefox, WebKit, perangkat nyata dan metrik lapangan
(CrUX) dicatat apa adanya dan tidak pernah dihitung lulus tanpa bukti.

Untuk membuat arsip rilis baru dari pohon kerja: `npm run archive`. Langkah ini
menolak arsip yang berisi file lingkungan, kredensial, `node_modules` atau
`.next`. Langkah `suites` dan `admin-flow` butuh `DATABASE_URL`, `psql`,
Python dengan Playwright, dan `ADMIN_SEED_EMAIL`/`ADMIN_SEED_PASSWORD` di
lingkungan; tanpa itu langkahnya NOT TESTED. Jalankan hanya terhadap database
lokal, karena tes membuat dan menghapus catatannya sendiri dan mengembalikan
pengaturan situs.
