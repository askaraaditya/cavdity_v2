# Project Spec — Addendum

**Status:** TARGET  
**Dependency:** Varies per section; see ADMIN-CMS-SPEC-ADDENDUM-* files for per-feature dependency analysis.  
**Technical Debt / Known Issues:** N/A — describes intent, not implementation.  
**Evidence:** N/A.  
**Related Files:** PRODUCT.md (tracks real status of items from this spec as they get built), ROADMAP.md  
**Verification:** N/A until IMPLEMENT is issued.  

*(No fabricated date/version number: this project has no git tags or CI-generated version yet, see QUALITY-GATE.md. Recency is tracked by which conversation turn last touched the file, not a calendar date, since no automated versioning exists.)*


> Catatan: dokumen ini menyimpan tambahan requirement yang diminta di chat,
> **ditambahkan, bukan menggantikan** brief awal (Part 1–6) yang sudah ada di
> riwayat percakapan. Tidak ada bagian brief sebelumnya yang dihapus atau
> diubah oleh file ini.

---

ADMIN CMS (WAJIB - TIDAK BOLEH DIHAPUS)

Website WAJIB memiliki Full Enterprise Admin CMS yang dapat mengelola seluruh isi website tanpa membuka source code.

Authentication

Login

Logout

Session Management

Remember Me

JWT / Secure Session

Middleware Protection

Role Based Access


Role:

Super Admin

Admin

Editor

Guest


Semua halaman admin WAJIB protected.


---

ADMIN DASHBOARD

Dashboard harus professional seperti

Vercel

Stripe

Notion

Linear

Framer

Apple


Dashboard berisi

Overview

Total Visitor

Today Visitor

Online Visitor

Total Project

Total Blog

Total Gallery

Total Skill

Total Experience

Total Contact

Total Feedback

Total Download CV

Total Resume View

Total Portfolio View


Chart

Daily

Weekly

Monthly

Yearly


Realtime Update

Activity Log

System Status

API Status

Database Status

Storage Status

Performance Monitor


---

ADMIN HERO

Admin dapat mengubah

Nama

Subtitle

Description

CTA Button

Background

Video

Image

Social Media

Resume

Badge

Typing Animation

Availability Status


Tanpa coding.


---

ADMIN ABOUT

CRUD

Biodata

Photo

Description

Timeline

Experience

Education

Achievement

Awards

Certificate


Drag and Drop.


---

ADMIN SKILLS

CRUD

Kategori: Frontend, Backend, Mobile, AI, Machine Learning, Automation,
Networking, Embedded System, IoT, PLC, SCADA, Instrumentation, Electronics,
Mechanical, Design, Cloud, DevOps, Database

Setiap skill memiliki: Icon, Logo, Progress, Description, Experience,
Project Count, Certificate, Color, Gradient, Category


---

ADMIN PROJECT

CRUD Project dengan field: Title, Slug, Category, Thumbnail, Gallery, Video,
Github, Demo, Documentation, Tech Stack, Difficulty, Duration, Description,
Feature, SEO, Tags, Status, Featured, Published Date, Sort Order, Visibility,
Internal Link, External Link, Markdown Support, Rich Text Editor, Syntax
Highlight, Auto Save, Draft, Publish, Preview, Schedule Publish


---

ADMIN BLOG

Full CMS mendukung Markdown, MDX, Code Highlight, Table, Image, Gallery,
Quote, Video, Math, Diagram, Callout, Alert, TOC, Reading Time, Auto Slug,
Canonical, Meta SEO, Open Graph, Twitter Card, Schema, FAQ Schema,
Breadcrumb, Related Post, Category, Tag, Author, Draft, Publish, Scheduled
Publish


---

ADMIN EXPERIENCE

CRUD: Company, Position, Logo, Location, Start, End, Description,
Achievement, Technology, Certificate


---

ADMIN EDUCATION

CRUD: School, University, Degree, Major, Year, Description, Certificate,
Score, Photo


---

ADMIN CERTIFICATE

CRUD: Issuer, Certificate Name, Image, Credential ID, Credential URL,
Issue Date, Expired Date


---

ADMIN GALLERY

Upload Image, Video, PDF, GIF, WEBP, SVG, PNG, JPG, JPEG, MP4, MOV, WEBM.
Drag Drop Upload, Bulk Upload, Folder, Album, Category, Tag, Compression,
Lazy Loading


---

ADMIN CONTACT

CRUD: Email, Phone, Whatsapp, LinkedIn, Instagram, GitHub, GitLab, Discord,
Facebook, Threads, X, Youtube, Telegram, Location, Google Maps,
Jam Operasional


---

ADMIN FEEDBACK

Semua feedback masuk dashboard. Admin dapat Reply, Delete, Archive, Spam,
Favorite, Pin, Export CSV, Export Excel, Export PDF


---

ADMIN SEO

Semua halaman dapat diatur: Meta Title, Meta Description, Meta Keyword,
OG Image, Canonical, Index, Noindex, Robots, Sitemap, Schema, Breadcrumb,
JSON-LD, FAQ Schema, Article Schema, Person Schema, Website Schema,
Portfolio Schema


---

ADMIN FILE MANAGER

Explorer seperti Windows: Folder, Rename, Delete, Copy, Paste, Move, Search,
Filter, Preview, Upload, Bulk Upload, Download, Compress, Extract,
Image Optimization, Video Optimization, Storage Usage


---

ADMIN DATABASE

CRUD semua data. Pagination, Sorting, Filtering, Search, Export, Import,
Backup, Restore, Realtime, Transaction, History, Audit Log


---

ADMIN USER MANAGEMENT

CRUD User, Role, Permission, Avatar, Password Reset, Invite User,
Disable User, Delete User, 2FA, Session Management, Login History,
IP History


---

ADMIN SETTINGS

General: Website Name, Logo, Favicon, Primary Color, Secondary Color,
Dark Mode, Language, Timezone, Email SMTP, Analytics, Social Media,
API Keys, Maintenance Mode, Cookie Banner, Privacy, Terms, License


---

ANALYTICS

Realtime Analytics, Google Analytics, Plausible, Microsoft Clarity, Heatmap,
Visitor Map, Traffic Source, Referral, Page Speed, Core Web Vitals,
Device Analytics, Browser Analytics, OS Analytics, Country Analytics,
City Analytics, Conversion Analytics


---

ADMIN PERFORMANCE

Image Compression, Auto WebP, Responsive Image, Cache, CDN, Edge Cache,
Lazy Loading, Preload, Prefetch, Minify, Tree Shaking, Code Splitting,
ISR, SSR, SSG, PWA, Offline Cache


---

ADMIN SECURITY

Rate Limit, CSRF, XSS Protection, SQL Injection Protection, Content Security
Policy, Helmet, Captcha, Cloudflare Ready, DDoS Ready, HTTPS Only,
Secure Cookie, Environment Variable, Encrypted Secret, Audit Log, Backup,
Recovery


---

ADMIN UI

Apple Quality, Glassmorphism, Smooth Animation, Responsive, Keyboard
Shortcut, Command Palette, Dark Mode, Light Mode, Resizable Panel,
Drag Drop, Context Menu, Loading Skeleton, Empty State, Toast, Modal,
Drawer, Tooltip, Popover, Infinite Scroll, Virtual List, Command Search.

Professional Experience setara Vercel Dashboard, Stripe Dashboard, Linear
Dashboard, Framer Dashboard, Notion Dashboard, dan GitHub Dashboard.

Seluruh fitur di atas WAJIB benar-benar berfungsi (production ready), bukan
sekadar tampilan (UI mockup).

---

# FULL VISUAL WEBSITE BUILDER CMS (NO-CODE) — WAJIB

Website WAJIB memiliki Full Visual Website Builder seperti gabungan:
WordPress, Elementor Pro, Framer, Webflow, Wix Studio, Shopify Theme Editor,
Notion, Canva, Vercel Dashboard. Bukan hanya CMS biasa.

Admin WAJIB dapat MEMBUAT, MENGUBAH, MENAMBAH, MENGHAPUS, MEMINDAHKAN,
MENYEMBUNYIKAN, MENDUPLIKASI seluruh isi website TANPA membuka source code
sedikit pun.

**Semua harus dinamis** — tidak boleh ada data hardcode; semua dari database;
semua halaman/section/komponen/menu/layout dapat dibuat dari dashboard.

**Visual Page Builder** — Home, About, Projects, Blog, Portfolio, Experience,
Gallery, Services, Contact, Resume, Certificate, Timeline, FAQ, Privacy
Policy, Terms, 404, Landing Page, Campaign Page, Coming Soon, Maintenance,
tanpa batas jumlah halaman.

**Section Builder** — Hero, About, Skill, Project, Experience, Timeline,
Gallery, Video, Counter, Statistics, Pricing, FAQ, Contact, Map, Partner,
Sponsor, Review, Testimonial, Roadmap, Accordion, Tabs, Carousel, CTA,
Newsletter, Footer, Navbar, Announcement, Marquee, Countdown, Banner,
Comparison, Table, Code Block, Markdown, Custom HTML, Custom React
Component, tanpa batas.

**Drag and Drop** — Drag, Drop, Resize, Duplicate, Copy, Paste, Delete,
Move, Hide, Lock, Unlock, Pin, Favorite, Reorder, Grouping, Ungroup,
Snap Grid, Undo, Redo, History, Version, Autosave.

**Visual Editor** — klik elemen (Heading, Paragraph, Button, Image, Video,
Card, Gallery, Timeline, FAQ, Pricing, Skill, Progress Bar, Counter, Code,
Markdown, SVG, Canvas, Chart, Table, Map, Accordion, Tabs, Slider) langsung
bisa diedit secara visual.

**Inline Editing** — klik text, langsung mengetik; Bold, Italic, Underline,
Strike, Highlight, Font, Size, Weight, Letter Spacing, Line Height,
Gradient Text, Stroke, Shadow, Animation, Color, Responsive Font.

**Image Editor** — Upload, Crop, Resize, Rotate, Compress, Remove
Background, Brightness, Contrast, Blur, Shadow, Border, Radius, Mask,
Overlay, Filter, Replace, Bulk Replace, WebP/AVIF Converter, Lazy Load,
Alt Text, Caption, SEO Image, Responsive Image.

**Video Editor** — Upload, Trim, Thumbnail, Poster, Autoplay, Loop, Mute,
Subtitle, Caption, Compression, Responsive, Lazy Load, Streaming Ready.

**Component Library** — Button, Card, Hero, Feature, Gallery, Pricing, FAQ,
Timeline, Blog Card, Skill Card, Project Card, Contact Form, Review,
Testimonial, Stat, Chart, Accordion, Modal, Drawer, Tooltip, Navbar,
Footer, Sidebar, Command Menu, Search, Breadcrumb — semua bisa dibuat
sendiri.

**Global Design System** — Color, Gradient, Typography, Spacing, Radius,
Shadow, Glass Effect, Blur, Animation, Transition, Dark/Light Mode,
Container Width, Breakpoint, Grid — semua halaman langsung mengikuti.

**Theme Builder** — Theme baru, Preset, Template, Style Kit, Component Kit,
Design System, Export, Import, Duplicate.

**Menu Builder** — Navbar, Sidebar, Footer Menu, Mega Menu, Dropdown,
Context Menu, Floating Menu, Mobile Menu, Bottom Navigation, tanpa coding.

**Form Builder** — Contact, Feedback, Survey, Questionnaire, Booking,
Registration, Newsletter, Application, Request, Custom Form; field tanpa
batas; Validation, Upload File, Email, Database, Webhook.

**Database Builder** — Table, Collection, Column, Field, Relation, Enum,
Boolean, JSON, Media, Date, Tag, Reference — tanpa coding.

**Content Builder** — Artikel, Berita, Tutorial, Project, Course,
Documentation, FAQ, Knowledge Base, Announcement, Release Note, Changelog —
otomatis tampil.

**File Manager** — Explorer seperti Windows: Folder, Subfolder, Rename,
Duplicate, Move, Delete, Preview, Search, Filter, Bulk Upload, Compress,
Extract, Recycle Bin.

**Media Manager** — Image, Video, Audio, PDF, Word, Excel, PowerPoint, ZIP,
RAR, SVG, WEBP, AVIF, GIF, MP4, MOV.

**Code Editor** (opsional) — HTML, CSS, SCSS, Tailwind, JavaScript,
TypeScript, React, Next.js, Node.js, Express, Python, PHP, Laravel, Go,
Rust, C, C++, C#, Java, Kotlin, Swift, Dart, Flutter, SQL, Markdown, YAML,
JSON, XML, SVG, Bash, Docker — tidak wajib digunakan.

**Custom Block** — Hero khusus, Card khusus, Slider khusus, Pricing khusus,
Animation khusus, Interactive Widget, Calculator, Dashboard, Chart, AI
Widget, 3D Widget, Canvas, WebGL, ThreeJS — tanpa mengubah struktur website.

**AI Website Assistant** — admin mengetik perintah natural language
("Buat section testimonial.", "Buat landing page.", "Buat FAQ.", dst.) dan
AI otomatis membuatnya.

**Version Control** — Autosave, Revision, Rollback, Restore, Draft,
Publish, Preview, Compare Version, History, Audit Log.

**Plugin System** — install module: Gallery, Chat, Analytics, AI, CMS,
Forum, Shop, Payment, Calendar, Maps, Search, SEO, Security,
Documentation, Course, Membership, dll — tanpa mengubah source code utama.

**Extensible System** — arsitektur WAJIB modular; developer atau AI di
masa depan WAJIB dapat menambahkan fitur/halaman/section/database/
komponen/modul/API/AI/dashboard/integrasi baru TANPA merusak fitur yang
sudah ada, TANPA menghapus kode lama, dan TANPA keluar dari design system
serta standar arsitektur proyek.
