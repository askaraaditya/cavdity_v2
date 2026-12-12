# Asset Manager: icons and pictures chosen in the admin

The admin can add SVG and PNG files, check them, see them on a light and a dark
surface, and choose them as the icon of a skill or a skill category. Visitors
only see the result. This file says what exists, how it is kept safe, and what
is not done.

Status words are the project's own. Asset Manager: IMPLEMENTED, TESTED.
Nothing here is PRODUCTION READY: every browser check ran in Chromium only, and
the address import was tested against the guard, not against the real libraries
(the build environment cannot reach them).

## What the admin can do

| Page | What it does |
| --- | --- |
| `/admin/assets` | Library: preview grid, search by name or tag, filter by category, type and status, pages of 24. |
| `/admin/assets/new` | Add an asset: upload a file, paste code, or import from an address. "Check and preview" comes first; saving is possible only after a check passes. |
| `/admin/assets/[id]` | Preview on light and dark, details, where it is used, replace the picture, earlier versions with restore, delete (Super Admin). |
| `/admin/assets/library` | The icons that ship with the site, for reference: line icons by family, technology logos, and the ready-made named components. |
| Skill and category forms | An Icon field: Automatic, Built-in icons, Logos, My files. |

## What can go in

| Source | Accepted | Notes |
| --- | --- | --- |
| File | `.svg`, `.png`, `.jsx`, `.tsx`, `.vue` | A component is read as text and its SVG is extracted. Nothing is run, imported or compiled. |
| Pasted code | SVG, JSX or Vue | Same path as a file. |
| Address | `https` only, from an allowed host | Allowed: svgl.app, thesvg.org, bookofshapes.com, cdn.simpleicons.org, cdn.jsdelivr.net, unpkg.com, raw.githubusercontent.com, plus the hosts in `ASSET_CDN_HOSTS`. |

Refused with a plain message: JPEG, GIF, WebP, ZIP, PDF, anything that is not
UTF-8 text or a PNG, and anything over the limits in `src/lib/assets/limits.ts`
(256 KB of source, 512 KB of PNG, 2048 px on the longest side, 3000 elements, 24
levels deep).

"Follow the template's text colour" redraws fixed colours as `currentColor`, so a
single-colour icon fits every template in light and dark. Leave it off for logos
and artwork with several colours; the preview shows both surfaces so the result
is visible before saving.

## How a file is made safe

The same pipeline runs in the preview and again on save, on the server. The
browser is never trusted to have checked.

1. The type is decided from the content (PNG signature), not the file name.
2. SVG, JSX and Vue text goes through an allowlist sanitiser
   (`src/lib/assets/svg-sanitize.ts`). Only drawing elements and drawing
   attributes survive. Scripts, event handlers, `foreignObject`, `style`,
   `javascript:` and every reference that leaves the file are refused, not
   quietly removed. Entity declarations are refused.
3. The stored markup is serialised again from the cleaned tree. The uploaded
   text is never stored.
4. A PNG is parsed chunk by chunk with CRCs checked, and rebuilt from the image
   chunks only. Text, camera and colour-profile chunks are dropped (the preview
   says how many bytes).
5. An address import checks the scheme and host list, resolves the name, refuses
   any non-public address (private, loopback, link-local, metadata, IPv4-mapped
   and 6to4 forms), connects to the address it checked, follows at most three
   redirects and re-checks each one, caps the size and stops after 8 seconds.
6. On the page an SVG is drawn as React elements (no `dangerouslySetInnerHTML`),
   and the stored markup is sanitised once more at render time, so a row edited
   by hand in the database still cannot put anything else on the page. Ids inside
   an SVG are prefixed per place on the page so two copies never share a gradient.
7. Served files (`/api/assets/<slug>`) go out with `nosniff`, a policy of
   `default-src 'none'; style-src 'unsafe-inline'; sandbox; frame-ancestors 'none'`,
   `Cross-Origin-Resource-Policy: same-origin`, and a fixed content type. Drafts
   are served only to a signed-in admin and never cached. A bad slug is a 404.

A bug the browser suite found in this layer: the site's blanket
`frame-ancestors` header in `next.config.ts` replaced the route's own policy, so
the sandbox was not in effect. A rule for `/api/assets/:path*` now comes last and
carries the full policy; `e2e_assets.py` asserts the header.

## Icon references

A skill or category stores one text value in its `icon` column:

| Value | Meaning |
| --- | --- |
| empty | Automatic: a technology logo when the skill name matches one, else a built-in icon from its words (API, PLC, brand), else none. A category picks a built-in icon from the words of its title. |
| `glyph:<name>` | A built-in line icon. |
| `brand:<name>` | A technology logo. |
| `asset:<slug>` | A file from the Asset Manager. |

The value is validated on save (`isValidIconRefInput`); an `asset:` reference
must exist. At render time a reference to a deleted or draft asset falls back to
the automatic icon, so the public page never has a hole or an error. Deleting an
asset sets every reference to it back to automatic in the same transaction.

On the public page the references are resolved once per request, the asset table
is read only when some skill names an asset, and the technology-logo registry
stays on the server (the public first-load scripts do not contain it; the browser
suite checks this).

## Versions

Replacing a picture keeps the old one as a numbered version with an optional
note; the last 10 are kept. Restoring keeps what was live as a new version
first, so a restore can be undone. A replacement must be the same type as the
asset it replaces.

## Where the code is

| Part | Path |
| --- | --- |
| Pipeline (parse, sanitise, rebuild, fetch) | `src/lib/assets/` |
| Icon references and automatic choices | `src/lib/assets/icon-ref.ts`, `slot-icon.ts` |
| Public drawing | `src/components/icons/AssetGraphic.tsx`, `SlotIcon.tsx`, `IconSlot.tsx` |
| Named components | `src/components/icons/NamedIcons.tsx` |
| Queries and actions | `src/lib/queries/assets.ts`, `src/lib/actions/assets.ts` |
| Serving route | `src/app/api/assets/[slug]/route.ts` |
| Admin pages and forms | `src/app/admin/assets/`, `src/components/admin/Asset*.tsx`, `IconPicker.tsx` |
| Tables | `visual_assets`, `asset_versions`, and `icon` on `skills` and `skill_categories` (migration `0010_asset_manager.sql`) |

## Checks

| Check | Result |
| --- | --- |
| `npm run check:svg` (sanitiser: allowed drawing, every kind of attack, round trips) | 120 / 120 |
| `npm run check:assets` (PNG, JSX and Vue extraction, address guard, icon references, automatic choices) | 183 / 183 |
| `e2e_assets.py` (upload, refusals, stored content, library filters, XSS in a name, serving headers, picker by keyboard, tampered icon values, public icons in four layouts at 390 and 1280 px, bundle check, replace, restore, delete, built-in library page, fallback glyphs, widths 320 to 1440) | 120 / 120 |

## Not done, said plainly

- The address import was never run against the real libraries: the build
  environment's network allowlist refuses them (svgl.app was unreachable). The
  guard, the redirect and size handling are unit-tested with an injected
  fetcher; a real import has not been seen.
- Licences are the admin's to record. The importer writes where a file came
  from; it does not read or judge a licence.
- JSX and Vue are read as static text. A component that builds its SVG with
  logic (loops, conditions, imports) is refused, not evaluated.
- Illustrations and background patterns as a separate asset type are not built;
  an SVG of any kind can be stored and drawn, but only the two icon slots (skill
  and category) read it today.
- No real phone, tablet or screen reader was used. The picker works with the
  keyboard and has names on every control; that was tested in Chromium only.
