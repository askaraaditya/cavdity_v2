# Project Spec — Addendum 6 (Proposed Visual Redesign Direction)

**Status:** TARGET (requirement record) — one entry may note BLOCKED where a specific dependency is named  
**Dependency:** See each addendum's own content for specific dependencies (e.g. LLM API key for CV Intelligence).  
**Technical Debt / Known Issues:** N/A — describes intent, not implementation.  
**Evidence:** N/A — no implementation exists yet for the content of this file.  
**Related Files:** PRODUCT.md (tracks real status as items get built), ROADMAP.md  
**Verification:** N/A until IMPLEMENT is issued for a specific item.  

*(No fabricated date/version number: this project has no git tags or CI-generated version yet, see QUALITY-GATE.md. Recency is tracked by which conversation turn last touched the file, not a calendar date, since no automated versioning exists.)*


> Ditambahkan, bukan menggantikan. Addendum 1-5 dan brief awal Part 1-6
> tetap berlaku tanpa perubahan.

## Kenapa ini TIDAK saya masukkan ke `docs/DESIGN.md`

Pesan ini mengirim sebuah "DESIGN.md Version 2.0 Production" yang
menyatakan dirinya sendiri sebagai satu-satunya sumber kebenaran, wajib
diikuti tanpa pengecualian.

Beberapa pesan lalu, kamu sendiri yang menetapkan aturan ini untuk
`docs/DESIGN.md`: *"DESIGN.md bukan wishlist. DESIGN.md bukan inspirasi.
DESIGN.md adalah dokumentasi resmi yang merepresentasikan implementasi
aktual. Seluruh isi DESIGN.md harus diambil langsung dari source code."*

Dokumen baru ini bertentangan langsung dengan itu, dan juga bertentangan
langsung dengan apa yang sekarang ada di kode:

| Aspek | Yang ada di kode sekarang (`docs/DESIGN.md`) | Yang diminta di pesan ini |
|---|---|---|
| Primary color | `#0a66ff` | `#0B5FFF` |
| Heading font | Poppins | Space Grotesk / Satoshi / Clash Display |
| Body font | Inter | Inter / Manrope / Geist |
| Card radius | 24px (`--radius-xl`, sudah dipakai) | 24px (sama, kebetulan cocok) |
| Hero badge | Masih ada (belum dihapus, sudah 2x dicatat sebagai utang) | Eksplisit dilarang lagi |
| Landing page sections | Hero, About, Skills, Experience, Projects, Contact | + Journey, Testimonials, Blog, Gallery, FAQ (belum ada satupun) |
| Visual system | Glass morphism sederhana, tanpa SVG custom | SVG orbit/blob/dot-matrix/blueprint sebagai identitas visual, mesh gradient, motion system kompleks |

Kalau saya menimpa `docs/DESIGN.md` dengan isi pesan ini, dokumen itu
langsung berbohong tentang kode yang sebenarnya ada, persis hal yang
sudah berkali-kali kamu minta untuk tidak saya lakukan.

## Status yang jujur

Ini adalah **proposal redesign visual yang belum dikerjakan sama
sekali**, bukan dokumentasi dari sesuatu yang sudah ada. Statusnya: `NOT
STARTED`. Disimpan di sini sebagai referensi untuk nanti, terpisah dari
`docs/DESIGN.md` yang tetap menjelaskan kode yang benar-benar berjalan
hari ini.

## Cakupan nyata kalau ini dikerjakan

Ini bukan pekerjaan kecil. Redesign visual penuh berarti:

- Ganti 3 font (perlu font baru di-self-host via Fontsource atau serupa,
  sama seperti Inter/Poppins sekarang).
- Ganti seluruh token warna di `globals.css`, lalu audit ulang setiap
  komponen yang memakainya (Button, GlassCard, ProjectCard, SkillBar,
  Navbar, dll.) supaya tetap konsisten.
- Bangun sistem ilustrasi SVG custom (orbit, blob, dot matrix, blueprint)
  dari nol, karena ini bukan sesuatu yang bisa diambil dari library icon
  seperti Lucide.
- Bangun section baru yang belum ada sama sekali: Journey, Testimonials,
  Blog, Gallery, FAQ, masing-masing butuh model data sendiri kalau mau
  CMS-editable (konsisten dengan pola Projects/Skills yang sudah
  terbukti).
- Motion system yang jauh lebih kompleks (parallax, mouse tracking, SVG
  drawing, clipPath animation, pinned/horizontal scroll) di atas
  Framer Motion yang sudah dipakai.

## Rekomendasi langkah kalau ingin lanjut

Sama seperti CV Intelligence, ini butuh keputusan skala dulu sebelum
dikerjakan, bukan dikerjakan sekaligus:

1. Konfirmasi arah warna/font final (karena tabel di atas menunjukkan
   pesan ini sendiri sedikit berbeda dari `docs/DESIGN.md` yang ada,
   perlu satu keputusan final, bukan dua sumber kebenaran).
2. Pilih satu section baru dulu untuk dibangun penuh (data model + admin
   CRUD + tampilan publik), bukan lima section sekaligus.
3. Baru masuk ke sistem SVG/motion yang lebih kompleks, di atas fondasi
   yang sudah stabil.

Tidak dikerjakan di respons ini. Menunggu instruksi lebih spesifik dari
kamu tentang mana yang mau dikerjakan lebih dulu.
