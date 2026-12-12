# Project Spec — Addendum 8 (Story Engine & Narrative Management System)

**Status:** TARGET (requirement record) — one entry may note BLOCKED where a specific dependency is named  
**Dependency:** See each addendum's own content for specific dependencies (e.g. LLM API key for CV Intelligence).  
**Technical Debt / Known Issues:** N/A — describes intent, not implementation.  
**Evidence:** N/A — no implementation exists yet for the content of this file.  
**Related Files:** PRODUCT.md (tracks real status as items get built), ROADMAP.md  
**Verification:** N/A until IMPLEMENT is issued for a specific item.  

*(No fabricated date/version number: this project has no git tags or CI-generated version yet, see QUALITY-GATE.md. Recency is tracked by which conversation turn last touched the file, not a calendar date, since no automated versioning exists.)*


> Ditambahkan, bukan menggantikan. Addendum 1-7 dan brief awal tetap berlaku.

## Requirement Impact Analysis

**Ini bukan fitur baru yang berdiri sendiri — ini perluasan langsung dari
"Website Operating System" vision yang sudah tercatat di
`DESIGN-SPEC.md` sebagai item yang "needs its own scoping pass."** Story
Engine menambah lapisan naratif (urutan section, transisi, story
variant) di atas kebutuhan visual builder yang sudah dicatat sebelumnya.
Digabung, keduanya sama-sama butuh satu fondasi teknis yang sama: sebuah
**layout/section schema yang hidup di database**, bukan hardcoded di
React components seperti sekarang.

### Database Impact

Skema minimum yang dibutuhkan (belum dibuat):
- `stories`: id, page_id, title, style (enum: personal/professional/
  corporate/dst.), status (draft/published), version.
- `story_sections`: id, story_id, section_type, variant, sort_order,
  content (JSON, karena tiap section_type punya field berbeda), visible.
- `content_versions`: histori perubahan (sama seperti Addendum 7 poin 5).

Ini **bukan** perluasan dari tabel `projects`/`skills` yang sudah ada.
Keduanya tetap seperti sekarang. Story Engine adalah lapisan terpisah
yang, kalau dibangun, kemungkinan akan *mengambil data* dari
`projects`/`skills` untuk ditampilkan di dalam sebuah Story, bukan
menggantikannya.

### Frontend Impact

Setiap section publik saat ini (`Hero.tsx`, `Skills.tsx`, dst.) adalah
komponen React dengan struktur tetap. Section Variant System ("Hero
Variant", "Timeline Variant", dst., masing-masing "harus berbeda secara
visual, tidak boleh sekadar ganti warna") berarti setiap section butuh
≥2 implementasi visual berbeda yang dipilih at runtime berdasarkan data
dari `story_sections.variant`. Ini bukan penambahan kecil ke komponen
yang ada, ini pola arsitektur baru: render komponen dinamis berdasarkan
tipe data, bukan import statis seperti sekarang.

### AI Impact (Narrative AI)

Sama seperti CV Intelligence: "AI memberikan alternatif headline/story/
CTA" butuh LLM call nyata. **Status: Blocked by Dependency**, blocker
yang sama, keputusan API key yang sama, belum ada jawaban.

### Analytics Impact (Story Analytics)

"Section paling banyak dilihat, scroll completion, heatmap, engagement
rate" butuh pipeline analytics nyata (event tracking client-side +
storage + agregasi). `docs/PRODUCT.md` sudah mencatat: "No analytics
provider is connected." Ini bukan sekadar dependency kecil, ini butuh
keputusan provider (Vercel Analytics / Plausible / custom event
pipeline) plus skema database untuk menyimpan event, sebelum "AI
memberikan rekomendasi berdasarkan data nyata" bisa berarti apa-apa. Kalau
tidak ada data nyata, rekomendasi apa pun berbasis itu otomatis palsu,
persis yang dilarang di aturan "Tidak Ada Fitur Palsu."

## Status: NOT STARTED (seluruh Story Engine)

Ditambahkan ke `docs/ROADMAP.md` sebagai item yang perlu scoping,
sejajar dengan visual builder, karena keduanya berbagi fondasi teknis
yang sama (section schema di database). Menyelesaikan salah satu tanpa
mempertimbangkan yang lain berisiko membangun dua sistem section-rendering
yang berbeda dan tidak konsisten, persis yang dilarang di aturan "No
Duplication."
