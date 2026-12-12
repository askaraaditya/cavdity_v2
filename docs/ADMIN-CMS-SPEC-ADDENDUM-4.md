# Project Spec — Addendum 4 (Production Layout, DESIGN.md/PRODUCT.md Governance, UI Reference Integration)

**Status:** TARGET (requirement record) — one entry may note BLOCKED where a specific dependency is named  
**Dependency:** See each addendum's own content for specific dependencies (e.g. LLM API key for CV Intelligence).  
**Technical Debt / Known Issues:** N/A — describes intent, not implementation.  
**Evidence:** N/A — no implementation exists yet for the content of this file.  
**Related Files:** PRODUCT.md (tracks real status as items get built), ROADMAP.md  
**Verification:** N/A until IMPLEMENT is issued for a specific item.  

*(No fabricated date/version number: this project has no git tags or CI-generated version yet, see QUALITY-GATE.md. Recency is tracked by which conversation turn last touched the file, not a calendar date, since no automated versioning exists.)*


> Ditambahkan, bukan menggantikan. Addendum 1-3 dan brief awal Part 1-6
> tetap berlaku tanpa perubahan.

## Klarifikasi penting: DESIGN.md dan PRODUCT.md

Pesan ini mewajibkan "ikuti DESIGN.md 100%" dan "PRODUCT.md adalah acuan
utama fitur" sebagai sumber kebenaran.

**Fakta di project ini: kedua file itu belum pernah dibuat.** Tidak ada
`DESIGN.md` atau `PRODUCT.md` di riwayat percakapan maupun di repo. Saya
tidak bisa "mengikuti 100%" dokumen yang tidak ada isinya, dan saya tidak
akan berpura-pura sudah mengikutinya.

Yang saya lakukan sebagai gantinya: membuat `docs/DESIGN.md` yang berisi
token desain yang **sungguh-sungguh sedang dipakai** di `globals.css` saat
ini (bukan aspirasi/wishlist), supaya ke depannya dokumen ini benar-benar
bisa jadi acuan nyata, bukan daftar keinginan yang tidak match dengan kode.
`PRODUCT.md` belum saya buat karena scope fitur di brief (CMS penuh,
visual builder, dst.) jauh lebih besar dari yang sudah terbangun; membuat
PRODUCT.md sekarang berarti mendokumentasikan fitur yang belum ada sebagai
kalau sudah ada, yang menyesatkan.

## Status jujur terhadap poin-poin di pesan ini

**Sudah benar-benar ada dan berfungsi:**
- Admin tersembunyi dari UI publik, dilindungi auth + role di level schema.
- Kontak (email, WhatsApp, Instagram personal & brand, LinkedIn) sudah benar
  dan berfungsi di Social Dock dan Contact section.
- Floating Social Dock dengan glass morphism, magnify-on-hover, keyboard
  accessible.
- Reaction Bar dengan hover, animasi counter, accessible.
- Contact form dengan validation, loading/success/error state, honeypot
  spam protection, tersimpan lewat email (jika Resend dikonfigurasi) atau
  log server.
- Projects CRUD penuh dari Admin, real-time muncul di halaman publik.

**Belum ada, dan saya tidak akan klaim sudah ada:**
- Technology/skills showcase belum dikelompokkan per kategori
  (Frontend/Backend/Cloud/dst.) dengan CMS editable; Skills section saat
  ini masih dari file statis, dikelompokkan tapi tidak selengkap daftar di
  pesan ini.
- Project Structure Folder Card (expandable folder tree) belum dibangun
  sama sekali.
- Feedback form dengan "mood button" terpisah dari Contact form belum ada
  (yang ada baru satu Contact form).
- Testimonials, FAQ, Gallery: belum ada model data, belum ada CRUD admin,
  belum ada section di halaman publik.
- Admin belum bisa: tambah/hapus halaman, ubah urutan section, aktif/
  nonaktif section, ubah warna/typography dari CMS, upload gambar/video/
  PDF. Ini semua bagian dari "visual builder" skala besar yang sudah saya
  jelaskan di respons sebelumnya sebagai proyek terpisah, belum berubah.
- Hero masih pakai badge kecil di atas ("Available for select freelance
  projects"), yang menurut Addendum 2 seharusnya dihapus. Masih belum
  saya kerjakan.

Saya tidak akan menandai bagian-bagian ini sebagai selesai sampai memang
sungguh dibangun dan diuji, mengikuti proses yang sama seperti Projects
CRUD (build, typecheck, lint, e2e test).
