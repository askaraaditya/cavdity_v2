# Project Spec — Addendum 7 (Engineering Review: Platform Capabilities)

**Status:** TARGET (requirement record) — one entry may note BLOCKED where a specific dependency is named  
**Dependency:** See each addendum's own content for specific dependencies (e.g. LLM API key for CV Intelligence).  
**Technical Debt / Known Issues:** N/A — describes intent, not implementation.  
**Evidence:** N/A — no implementation exists yet for the content of this file.  
**Related Files:** PRODUCT.md (tracks real status as items get built), ROADMAP.md  
**Verification:** N/A until IMPLEMENT is issued for a specific item.  

*(No fabricated date/version number: this project has no git tags or CI-generated version yet, see QUALITY-GATE.md. Recency is tracked by which conversation turn last touched the file, not a calendar date, since no automated versioning exists.)*


> Ditambahkan, bukan menggantikan. Addendum 1-6 dan brief awal tetap berlaku.

Requirement Impact Analysis untuk 24 poin "Engineering Review" yang
dikirim. Fokus pada poin yang punya dampak arsitektur nyata (bukan
prinsip umum yang sudah dijalankan, seperti "jangan buat fitur tanpa
tujuan" yang sudah menjadi cara kerja sejak Projects/Skills CRUD).

## Dampak terhadap arsitektur yang sudah ada

**Poin 5 (Version Control untuk CMS) + Poin 8 (Staging Mode).**
Saat ini `projects` dan `skills` punya kolom `status` (`DRAFT`/`PUBLISHED`)
saja, tanpa histori. Draft → Preview → Review → Approve → Publish yang
diminta di poin 8 butuh state tambahan (`DRAFT` saja tidak cukup untuk
alur "Review" dan "Approve" terpisah), dan poin 5 butuh tabel histori
per-record (`project_versions`, `skill_versions`, atau pendekatan generik
`content_versions` dengan `content_type` + `content_id` + snapshot JSON).
**Database Impact**: tabel baru wajib, tidak menyentuh tabel yang ada.
**Migration Strategy**: additive, sama seperti migrasi Skills sebelumnya,
tidak mengubah data lama.

**Poin 6 (Auto Save).** Server actions saat ini (`createProject`,
`updateProject`, dst.) menyimpan saat submit, bukan saat mengetik.
Auto-save butuh debounced client-side calls ke endpoint terpisah, plus
strategi "draft yang belum disimpan permanen" (biasanya tabel/kolom
terpisah dari data published, supaya auto-save tidak menimpa versi live
sebelum admin sengaja publish). **Frontend Impact**: form components
(`ProjectForm`, `SkillCategoryForm`, dst.) butuh perubahan signifikan,
dari "submit sekali" ke "sync berkelanjutan."

**Poin 9 (Permission System: Developer, Owner, Editor, Content Writer,
HR, Guest).** Role enum saat ini hanya `SUPER_ADMIN`/`ADMIN`
(`src/db/schema.ts`), dan seperti dicatat berkali-kali di `PRODUCT.md`,
bahkan dua role ini pun belum benar-benar dibedakan perilakunya di kode
(`requireAdmin()` cuma cek sesi ada atau tidak). Permintaan ini menaikkan
dari 2 role jadi 6 role, ditambah permission granular per-role. **Ini
langsung menaikkan prioritas item "role enforcement" yang sudah tercatat
sebagai technical debt** dari sekadar "role dibedakan" menjadi "sistem
permission granular 6-role." **Database Impact**: enum `user_role`
di-extend (additive, aman), plus kemungkinan tabel `permissions` terpisah
kalau granularitasnya per-fitur, bukan cuma per-role.

**Poin 10 (Audit Log).** Tidak ada satupun tabel/mekanisme audit log saat
ini. Setiap create/update/delete di `projects.ts` dan `skills.ts` action
files perlu ditambah pencatatan (siapa, kapan, apa yang berubah).
**Database Impact**: tabel `audit_log` baru (actor, action, entity_type,
entity_id, diff, timestamp). **Backend Impact**: setiap server action
mutating perlu baris tambahan untuk menulis log, di semua file actions
yang sudah ada (`projects.ts`, `skills.ts`, `auth.ts`) dan yang akan
datang.

**Poin 11 (Media Library).** Belum ada sama sekali. Project ini belum
punya storage provider terkonfigurasi (dicatat sebagai `NOT STARTED` di
`PRODUCT.md`: "No storage provider... is wired up"). Ini dependency
nyata: perlu keputusan provider (Vercel Blob / Cloudinary / S3) sebelum
implementasi bisa dimulai, sama seperti CV Intelligence butuh keputusan
API key LLM.

**Poin 12 (Component Library terdokumentasi).** Sudah sebagian jalan:
`docs/DESIGN.md` sudah punya tabel inventory komponen nyata. Ini
requirement yang paling dekat dengan "sudah terpenuhi", tinggal
dipertahankan konsisten setiap kali komponen baru dibuat (sudah jadi
kebiasaan sejak Skills CMS).

## Ringkasan status (ditambahkan ke PRODUCT.md)

Lihat `docs/PRODUCT.md` bagian "Platform capabilities (Addendum 7)" untuk
baris status per-kapabilitas.
