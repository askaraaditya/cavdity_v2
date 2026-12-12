# Cavdity Visual — Portfolio

Portfolio site for Mohamad Aditya Subagja / Cavdity Visual. Next.js 16 (App
Router), TypeScript (strict), Tailwind CSS v4, Framer Motion, Drizzle ORM +
PostgreSQL, Auth.js (credentials login) for the admin CMS.

## Getting started

1. Copy `.env.example` to `.env.local` and fill in:
   - `DATABASE_URL`: a Postgres connection string. Free option: create a
     project at [neon.tech](https://neon.tech) or [supabase.com](https://supabase.com)
     and paste the connection string it gives you.
   - `AUTH_SECRET`: generate one with `openssl rand -base64 32` (at least 32
     characters). Do not change it later without reading `docs/SECURITY.md`.
   - `AUTH_URL`: the public address with `https://` on a live site, so session
     cookies are marked `Secure`.
   - `ADMIN_SEED_NAME` / `ADMIN_SEED_EMAIL` / `ADMIN_SEED_PASSWORD`: used once
     to create your first admin login. The password must pass the password
     policy (12 or more characters, not common, not containing the e-mail or
     name); the seed refuses a weak one. Use an admin e-mail that differs from
     the public contact e-mail.

2. Install dependencies and set up the database:

```bash
npm install
npm run db:generate   # generate SQL migration from the schema (only needed after schema changes)
npm run db:migrate    # apply migrations to your database
npm run db:seed       # create the first Super Admin user and the base content (no example projects)
```

3. Run the app:

```bash
npm run dev
```

Open http://localhost:3000 for the public site, and
http://localhost:3000/admin/login to sign in with the email/password from
`ADMIN_SEED_EMAIL` / `ADMIN_SEED_PASSWORD`.

```bash
npm run build      # production build
npm run start      # run the production build locally
npm run lint        # ESLint
npx tsc --noEmit   # type-check
npm run db:studio  # visual database browser (Drizzle Studio)
```

Example projects are created only when `SEED_EXAMPLE_PROJECTS=true` is set (for
local development). Without it a fresh site shows an empty projects section until
you add real work in `/admin/projects`.

## Admin account security

Everything about the admin account lives in `/admin/security`: change password,
two-step sign-in (authenticator app, 8 one-time recovery codes), the devices that
are signed in (each can be signed out at once), a recent activity log and a
checklist of the settings that matter (secret length, https address, a separate
admin e-mail, two-step on, password changed). Sign-ins are rate limited, including
direct requests to the sign-in route and authenticator code guesses.

If the password or the phone is lost, run
`npm run admin:reset-password -- --email you@example.com` (add
`--disable-two-step` to also clear the authenticator and recovery codes). There is
no e-mail based "forgot password".

## Admin CMS

`/admin` is a real, database-backed CMS, not a mockup:

- **Login** at `/admin/login` (email + password, hashed with bcrypt, plus an
  authenticator code when two-step sign-in is on; session via Auth.js JWT cookies,
  each tied to a revocable device session in the database).
- **Every `/admin/*` route is protected** by `src/proxy.ts` (Next.js's
  middleware convention as of v16), which redirects anonymous visitors to
  the login page. There is deliberately no "Admin" link anywhere on the
  public site, by design.
- **Projects CRUD** is fully wired: create, edit, delete, publish/draft
  toggle, all backed by real database writes. Publishing a project makes it
  appear on the public homepage immediately (the homepage renders
  dynamically per request rather than being cached at build time).
- **Skills CRUD** (categories + individual skills) works the same way.
- **Testimonials CRUD** works the same way, plus an optional author photo
  upload (see "Photo and video uploads" below).
- **Projects accept a thumbnail image and a demo video** (uploaded to
  Cloudinary). Thumbnails are cropped to 16:9; videos are shown whole,
  letterboxed, never cropped or stretched.
- **Profile** (`/admin/profile`) edits the name, role, tagline and photo
  shown in the homepage hero. Without a photo, the hero shows an initials
  monogram.
- **Appearance** (`/admin/appearance`) and **Templates** (`/admin/templates`)
  decide how the public site looks and behaves: theme, component style,
  accent, colour mode, hero / projects / skills / navigation layouts,
  animation, and nineteen complete website templates with optional Numbers
  band, Call to action and Project gallery. Five of them (Arcade, Lineup,
  Glacier, Meadow, Voyage) also show Services, Pricing, Process and FAQ,
  managed on `/admin/services`, `/admin/pricing`, `/admin/process` and
  `/admin/faq`. The **Template Manager** (`/admin/templates/manager`) lists the
  45 pages of the reference PDF, the template built from each, its status, a
  preview of the whole page or one section, the design tokens, a side-by-side
  compare and the order of each template's sections. Visitors get no switcher; they see
  exactly what you save, and an open page follows within about 15 seconds.
  "Preview on site" shows unsaved choices to you alone. See
  `docs/ARCHITECTURE.md`.
- **Scroll behaviour** is part of Appearance (Motion and extras tab): each
  template enters content in its own way (each template has its own, or
  pin one for the whole site), the reading progress can be a top bar, a side rail
  or a back-to-top ring, and "Depth while scrolling" turns photo parallax and
  the self-drawing line (the Skiper19 stroke, shown in the margins of screens
  1408px wide and up) on or off. Nothing is hidden without JavaScript or for
  visitors who prefer reduced motion. See `docs/ARCHITECTURE.md`, "Scroll
  behaviour".
- **Content** (`/admin/content`) edits every word on the public site: the
  tagline (on the Profile page), the hero intro and buttons, menu links, all
  section headings and descriptions, the About story and its four figures,
  labels, contact-form texts, footer, error pages, screen-reader labels and
  the search-engine title and description (142 texts in 16 groups, searchable).
  Each text can be reset to its default, mistakes are explained while typing,
  and a save shows on the real site at once and on open pages within about 15
  seconds. It works the same in every template. Only changed texts are
  stored; a Super Admin can reset them all.
- **Assets** (`/admin/assets`) is a library of SVG and PNG icons and pictures.
  Upload a file, paste code (an SVG, or a React or Vue component that only draws
  one) or import from an allowed address; every file is checked, rebuilt in a
  safe form and previewed on a light and a dark surface before it is saved. Then
  choose it in the Icon field of a skill or a skill category (or pick a built-in
  line icon or a technology logo; "Automatic" picks one from the name).
  Replacing a picture keeps 10 versions, and deleting one puts every skill that
  used it back on its automatic icon. Details and limits: `docs/ASSETS.md`.
- **Experience** (`/admin/experience`) manages the jobs and studies in the
  Experience section: add, edit, draft or publish, order, and (Super Admin)
  delete.
- **On phones** the admin uses a top bar with a slide-in menu; every
  upload and action control is at least 44px tall.
- **Overview dashboard** shows real counts computed from the database
  (total/published/draft/featured projects). It does not show visitor or
  traffic analytics, because no analytics provider is connected. Wiring one
  up (Vercel Analytics, Plausible, etc.) is a separate, small addition.

**What's not built yet:** certificates, FAQ and a blog have no CMS yet (see
`docs/ROADMAP.md`). `src/content/timeline.ts` is now only the first-run seed
for the Experience table. Roles: deleting is limited to `SUPER_ADMIN`
(`requireSuperAdmin()`); creating and editing content only checks that
the user is signed in, so an `ADMIN` can still create and edit.

## Project structure

```
src/
  app/                  Routes, layout, metadata, sitemap/robots, API routes
    api/auth/            Auth.js route handler
    api/contact/         Contact form submission endpoint
    admin/               Protected CMS: login, overview, projects CRUD
  components/
    ui/                 Reusable primitives: Button, GlassCard, SectionHeading, Reveal, svg-follow-scroll (the self-drawing line)
    layout/             Navbar, Footer
    sections/           Page sections: Hero, About, Skills, Experience, Projects, Contact
    admin/               Admin-only components: sidebar, login form, project form, upload fields
    *.tsx               SocialDock, ProjectCard, ReactionBar, ContactForm, ThemeToggle/Provider
  content/              Typed static data used only as first-run seed sources (timeline.ts, skills.ts). Everything on the site reads from the DB
  db/
    schema.ts           Drizzle schema (users, projects, skills, testimonials, profile)
    client.ts           Database connection singleton
    seed.ts              First-run seed script
    migrations/          Generated SQL migrations
  lib/
    site-config.ts      Factory defaults for name, brand, contact info and social links (the admin's saved values win)
    scroll.ts           Scroll effects, progress styles and each template's own choice (read by the form, the action, the layout and the tests)
    copy/               Editable words: registry.ts (every key, its default and limits), groups/, validate.ts, build.ts, format.ts, links.ts
    actions/             Server actions (auth, projects CRUD)
    queries/              Read-only DB queries used by public pages
    utils.ts             cn() class merger + small helpers
  auth.ts                 Full Auth.js config (Node runtime: bcrypt + DB)
  auth.config.ts          Edge-safe subset shared with proxy.ts
  proxy.ts                Route protection for /admin/*
```

## What you need to fill in

This is a real, working, production-built app, but a few things are
placeholders on purpose because I don't have the real data:

- **GitHub and LinkedIn links** — GitHub starts blank, so its icon stays hidden
  until you add your profile URL on `/admin/content`. The LinkedIn address in
  `src/lib/site-config.ts` is a guessed slug: check it, and correct it there or
  on `/admin/content`.
- **Education entry** — `src/content/timeline.ts` seeds it as a **draft** with
  `"Your Institution Name"` as the school, so visitors never see a placeholder.
  Open `/admin/experience`, enter your real school and program, then publish it.
- **Seeded projects** in `src/db/seed.ts` — four realistic examples based on
  the skills/services you listed. Edit them from `/admin/projects` after your
  first deploy (no need to touch the seed file again), or edit the seed file
  before your first `npm run db:seed`.
- **Share image and icons** — generated from your name, role and brand colours
  (`src/app/opengraph-image.tsx`, `twitter-image.tsx`, `icon.tsx`,
  `apple-icon.tsx`), so there is no `public/og-image.png` to add. To use a real
  photo or brand mark instead, drop a file named `opengraph-image.png` into
  `src/app/`; Next.js then uses it in place of the generated one.
- **Contact form email delivery** — works right now (validates, rate-limits,
  responds with success), but without credentials it only logs submissions to
  the server console. To actually receive emails: sign up at
  [resend.com](https://resend.com), and set `RESEND_API_KEY` +
  `CONTACT_TO_EMAIL` in `.env.local`.

## Photo and video uploads

Testimonial photos, project thumbnails, project videos and the profile
photo upload to Cloudinary. Without it configured, the site still works
fully: testimonials show an initials avatar, the hero shows an initials
monogram, projects render without media, and every upload button shows a
clear "not configured" error rather than silently failing. Limits:
photos 5MB (testimonial) or 8MB (project thumbnail), video 50MB (mp4,
webm or quicktime).

The validation, auth and "not configured" paths are covered by automated
browser tests. A successful upload against the real Cloudinary API has
not been run (no credentials were available while building), so try one
upload after you add your keys.

To enable it: sign up free at [cloudinary.com](https://cloudinary.com),
grab your Cloud Name, API Key, and API Secret from the dashboard, and set
`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` in
`.env.local` (and in Vercel's environment variables for production).

## What's intentionally not built

Blog, certificates, education/experience CRUD, file
manager, SEO editor, analytics dashboard, role-based permissions beyond the
schema, and a visual/no-code page builder were all part of the original
brief but are not implemented. Each one individually is a reasonable
addition (the Projects CRUD is the template to copy); together, as a
full no-code visual builder rivaling Webflow or Framer, they are a
multi-year product in their own right, not something that can be
responsibly built without dedicated scoping.

## Checks

- `npm run lint` and `npx tsc --noEmit`: lint (zero warnings) and types.
- `npm run check:contrast`: replays the design tokens for every theme, accent
  and template in light and dark mode and fails below WCAG AA.
- `npm run check:svg` and `npm run check:assets`: the SVG sanitiser (allowed
  drawing, every kind of attack, round trips) and the rest of the asset pipeline
  (PNG, JSX and Vue extraction, the address guard, icon references).
- `npm run build`: production build.
- `npm run quality-gate`: every step of the quality gate, including the
  account security flow, the sidebar reach check, the password reset command, the
  upload signature check and the empty projects state of all 19 templates. See
  `docs/QUALITY-GATE.md`.
- Browser suites (Playwright, Python, run against a production build): see the verification record in `docs/ARCHITECTURE.md`.
- `npm run cypress:run` (site running, `CYPRESS_ADMIN_EMAIL` and
  `CYPRESS_ADMIN_PASSWORD` set): the Cypress spec in `cypress/e2e/`. **This spec
  has never been run**: the Cypress binary could not be downloaded where it was
  written, so it is NOT TESTED. After `npm install`, run `npx cypress install`
  once to fetch the binary.

## Design tokens

All colors, spacing, radius, and shadow values live as CSS variables in
`src/app/globals.css` under `:root` (light) and `.dark`. Change a value once
there and it propagates everywhere, no component hardcodes a color or radius.
