# Project Spec — Addendum 3 (Zero Bug UI/UX & Responsive Quality Gate)

**Status:** TARGET (requirement record) — one entry may note BLOCKED where a specific dependency is named  
**Dependency:** See each addendum's own content for specific dependencies (e.g. LLM API key for CV Intelligence).  
**Technical Debt / Known Issues:** N/A — describes intent, not implementation.  
**Evidence:** N/A — no implementation exists yet for the content of this file.  
**Related Files:** PRODUCT.md (tracks real status as items get built), ROADMAP.md  
**Verification:** N/A until IMPLEMENT is issued for a specific item.  

*(No fabricated date/version number: this project has no git tags or CI-generated version yet, see QUALITY-GATE.md. Recency is tracked by which conversation turn last touched the file, not a calendar date, since no automated versioning exists.)*


> Ditambahkan, bukan menggantikan. Addendum 1, Addendum 2, dan brief awal
> Part 1-6 tetap berlaku tanpa perubahan.

Isi permintaan: audit total di semua breakpoint (320px sampai fold
device), semua browser, semua OS, zero bug/warning/console error, seluruh
fungsi CMS (upload gambar/video/PDF, kelola blog/FAQ/testimonials/gallery/
categories/tags, dst.) benar-benar berfungsi, sebelum menyatakan proyek
selesai.

## Yang jujur bisa saya verifikasi sungguhan

- Type-check (`tsc --noEmit`), lint (`eslint --max-warnings=0`), dan
  production build, dijalankan ulang setiap kali ada perubahan kode.
- End-to-end functional test otomatis (Playwright + Chromium headless)
  untuk alur yang benar-benar ada: login, buat/edit/hapus project, cek
  project itu muncul/hilang di halaman publik, logout, proteksi ulang
  setelah logout.
- Screenshot visual di beberapa viewport (desktop 1440px, mobile 390px)
  dan kedua tema (light/dark) untuk pengecekan layout dasar.

## Yang tidak bisa saya klaim sudah teruji

- Browser sungguhan selain Chromium (Safari, Firefox, Edge, Samsung
  Internet) dan device fisik (iPhone, iPad, Fold, Android) tidak tersedia
  di sandbox ini. Simulasi viewport bukan pengganti sempurna untuk quirk
  rendering per-browser/per-OS asli.
- Fitur yang belum dibangun (upload gambar/video/PDF, blog, FAQ manager,
  testimonials, gallery, categories/tags manager, SEO/Open Graph editor
  dari admin, dst.) jelas belum bisa "lolos audit" karena belum ada kodenya
  sama sekali, bukan karena diabaikan.
- "Zero bug di semua kondisi penggunaan" bukan sesuatu yang bisa
  dibuktikan selesai secara mutlak oleh siapa pun, manusia maupun AI,
  untuk software real. Yang bisa saya pastikan: setiap fitur yang memang
  sudah dibangun, sudah lolos type-check, lint, build, dan test otomatis
  yang relevan sebelum saya sebut "selesai" untuk fitur itu secara
  spesifik, bukan untuk seluruh proyek yang scope-nya jauh lebih besar dari
  yang sudah dibangun.

Pendekatan saya ke depan: setiap fitur baru yang saya bangun akan melalui
proses yang sama seperti Projects CRUD (build, typecheck, lint, build,
e2e test, baru dianggap selesai), bukan diklaim selesai tanpa verifikasi.
