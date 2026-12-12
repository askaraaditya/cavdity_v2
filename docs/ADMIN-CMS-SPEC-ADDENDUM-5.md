# Project Spec — Addendum 5 (CV Intelligence System, detailed)

**Status:** TARGET (requirement record) — one entry may note BLOCKED where a specific dependency is named  
**Dependency:** See each addendum's own content for specific dependencies (e.g. LLM API key for CV Intelligence).  
**Technical Debt / Known Issues:** N/A — describes intent, not implementation.  
**Evidence:** N/A — no implementation exists yet for the content of this file.  
**Related Files:** PRODUCT.md (tracks real status as items get built), ROADMAP.md  
**Verification:** N/A until IMPLEMENT is issued for a specific item.  

*(No fabricated date/version number: this project has no git tags or CI-generated version yet, see QUALITY-GATE.md. Recency is tracked by which conversation turn last touched the file, not a calendar date, since no automated versioning exists.)*


> Ditambahkan, bukan menggantikan. Addendum 1-4 dan brief awal Part 1-6
> tetap berlaku tanpa perubahan.

This is a more detailed version of the CV Intelligence System first
requested and marked `Blocked by Dependency` in the previous message.
The extra detail here (audit categories, scoring dimensions, diff/
versioning workflow, public CV download) doesn't remove the blocker: it
still requires a real LLM call to do semantic CV understanding, scoring,
and grammar review, which needs an explicit decision from you (Anthropic
API key or equivalent) before any of it can be built for real rather than
faked.

**Status: Blocked by Dependency** (unchanged). Nothing in this addendum
is implemented. When the dependency is resolved, this becomes the
detailed spec for that work, staged the same way Skills CMS was: CV
storage/upload first (no AI needed for that part), then the AI analysis
layer on top once there's something real to call.

One specific thing worth flagging now, technical rather than a blocker:
"Public CV Download" (pengunjung dapat mengunduh CV terbaru, tombol
otomatis mengarah ke versi terbaru) needs file storage (the project has
none yet, no S3/Vercel Blob/Cloudinary configured) and a `cv_versions`
table with a `is_current` flag. That part has no AI dependency and could
be built independently of the LLM-blocked parts, if useful before the
API key decision is made.
