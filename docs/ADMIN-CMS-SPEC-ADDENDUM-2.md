# Project Spec — Addendum 2 (Visual Quality, Design Governance, Engineering Review)

**Status:** TARGET (requirement record) — one entry may note BLOCKED where a specific dependency is named  
**Dependency:** See each addendum's own content for specific dependencies (e.g. LLM API key for CV Intelligence).  
**Technical Debt / Known Issues:** N/A — describes intent, not implementation.  
**Evidence:** N/A — no implementation exists yet for the content of this file.  
**Related Files:** PRODUCT.md (tracks real status as items get built), ROADMAP.md  
**Verification:** N/A until IMPLEMENT is issued for a specific item.  

*(No fabricated date/version number: this project has no git tags or CI-generated version yet, see QUALITY-GATE.md. Recency is tracked by which conversation turn last touched the file, not a calendar date, since no automated versioning exists.)*


> Ditambahkan, bukan menggantikan. `docs/ADMIN-CMS-SPEC.md` (Addendum 1) dan
> brief awal Part 1-6 di riwayat percakapan tetap berlaku tanpa perubahan.

---

## ADMIN ENTRY (HIDDEN)

Tidak ada tombol/link Admin di area publik mana pun (navbar, sidebar,
footer, hero, mobile menu, dsb). Akses hanya lewat middleware-protected
URL langsung. Pengunjung umum tidak boleh mengetahui keberadaan Admin CMS.

**Status implementasi saat ini:** sudah terpenuhi. `/admin` tidak
dirender atau ditautkan dari halaman publik mana pun; satu-satunya jalan
masuk adalah mengetik URL secara langsung, dan middleware langsung
memblokir jika belum login.

## ZERO AI SLOP POLICY, NO EM DASH, UNIQUE DESIGN LANGUAGE, LUXURY DESIGN
## SYSTEM, NO VISUAL NOISE, CLEAR VISUAL HIERARCHY, NO SMALL BADGE ABOVE
## HERO, RESPONSIVE GOVERNANCE, PIXEL PERFECT POLICY, ANIMATION POLICY,
## PERFORMANCE FIRST

Aturan desain WAJIB untuk seluruh pengembangan berikutnya:

- Tidak ada karakter em dash (—) di copywriting mana pun.
- Tidak ada badge/pill/chip kecil ("Available", "Open To Work", dsb.) di
  paling atas Hero.
- Hindari gradient/glow/shadow/glass/blur/animasi berlebihan; visual harus
  bersih dengan hierarki jelas (primary focus, secondary focus, supporting
  content, CTA).
- Semua breakpoint (320px sampai 7680px+, termasuk foldable, notch/Dynamic
  Island safe area) harus bebas dari overflow, elemen bertabrakan, atau
  layout patah.
- Spacing/radius/shadow/typography konsisten mengikuti design token
  tunggal, bukan nilai acak.
- Motion harus punya tujuan UX, bukan hiasan; ringan dan GPU-accelerated.
- Target Lighthouse 95+, Core Web Vitals hijau.

**Catatan jujur:** beberapa poin di sini ("—" tidak boleh dipakai, tidak ada
badge kecil di atas Hero) bertentangan langsung dengan yang sudah dibangun
sebelumnya, contohnya Hero saat ini memakai badge "Available for select
freelance projects" di paling atas, dan beberapa copy memakai em dash. Ini
BUKAN saya abaikan; saya catat di sini secara eksplisit dan akan
menyesuaikannya di iterasi desain berikutnya begitu giliran mengerjakan
ulang bagian visual, supaya tidak mengklaim sudah sesuai padahal belum.

## IMPECCABLE WORKFLOW

Instruksi meminta menjalankan `npx impeccable install` lalu
`/impeccable init` dan `/impeccable polish <page>`.

**Catatan jujur:** "Impeccable" bukan tool publik yang saya kenali atau bisa
verifikasi di npm registry maupun dokumentasi Anthropic/Next.js/Vercel.
Saya tidak akan menjalankan perintah yang tidak bisa saya pastikan aman
dan nyata cara kerjanya. Kalau ini merujuk ke tool internal/proyek lain
yang kamu maksud, tolong beri tahu sumbernya (link repo/npm package), dan
saya akan cek dulu sebelum menjalankannya.

## ENGINEERING MINDSET, CRITIQUE FIRST, NO SHORTCUT, FUTURE PROOF, FAIL
## SAFE, SELF AUDIT, DOCUMENTATION

Prinsip kerja WAJIB untuk seluruh pengembangan berikutnya: review
kebutuhan sebelum menulis kode, tidak asal ikut instruksi jika ada
pendekatan lebih baik, tidak ada hardcode/magic number/dead code/hack,
arsitektur siap untuk skala besar, graceful error handling, self-audit
sebelum menyelesaikan setiap fitur, dan setiap keputusan arsitektur
penting didokumentasikan.

**Ini sudah menjadi cara kerja saya sejak awal proyek** (contoh nyata:
Prisma diganti ke Drizzle karena network sandbox tidak bisa menjangkau
binary engine-nya, bukan dipaksakan; middleware.ts diganti proxy.ts
mengikuti convention Next.js 16; bug redirect-ke-login pada Server Action
diinvestigasi sampai akar masalahnya ditemukan, bukan ditutupi). Saya akan
terus bekerja dengan prinsip yang sama di bagian-bagian berikutnya.
