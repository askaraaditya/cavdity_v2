import { pgTable, pgEnum, text, timestamp, boolean, integer, bigint, index, uuid, customType, jsonb } from "drizzle-orm/pg-core";

/**
 * Roles for the admin CMS. Kept intentionally small (2 roles) for this
 * first slice — Editor/Guest/Viewer roles from the spec can be added as
 * additional enum values later; every permission check in the codebase
 * reads from this single enum, so extending it is a one-place change.
 */
export const userRole = pgEnum("user_role", ["SUPER_ADMIN", "ADMIN"]);

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: userRole("role").notNull().default("ADMIN"),
  /** Authenticator (TOTP) secret, sealed with AES-256-GCM (src/lib/security/secret-box.ts). Null until two-step sign-in is set up. */
  totpSecretEnc: text("totp_secret_enc"),
  totpEnabled: boolean("totp_enabled").notNull().default(false),
  /** Time step of the last accepted code, so one code cannot be used twice. */
  totpLastStep: bigint("totp_last_step", { mode: "number" }),
  /** SHA-256 hashes of the unused one-time recovery codes. */
  recoveryCodeHashes: text("recovery_code_hashes").array().notNull().default([]),
  passwordChangedAt: timestamp("password_changed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/**
 * One row per signed-in browser. The signed cookie carries the row id; a request
 * is accepted only while the row exists, so removing a row signs that device out
 * at once (the cookie alone cannot be revoked).
 */
export const adminSessions = pgTable(
  "admin_sessions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    /** A short label such as "Firefox on Linux"; never the raw User-Agent. */
    device: text("device").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).notNull().defaultNow(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  },
  (table) => [index("admin_sessions_user_idx").on(table.userId)],
);

/** Security-relevant actions of an admin account, newest first on the Security page. */
export const securityEvents = pgTable(
  "security_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    detail: text("detail"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("security_events_user_created_idx").on(table.userId, table.createdAt)],
);

export type AdminSession = typeof adminSessions.$inferSelect;
export type SecurityEvent = typeof securityEvents.$inferSelect;

export const projectStatus = pgEnum("project_status", ["DRAFT", "PUBLISHED"]);

export const projects = pgTable("projects", {
  id: uuid("id").primaryKey().defaultRandom(),
  title: text("title").notNull(),
  slug: text("slug").notNull().unique(),
  role: text("role").notNull(),
  year: text("year").notNull(),
  description: text("description").notNull(),
  tags: text("tags").array().notNull().default([]),
  liveUrl: text("live_url"),
  repoUrl: text("repo_url"),
  thumbnailUrl: text("thumbnail_url"),
  videoUrl: text("video_url"),
  featured: boolean("featured").notNull().default(false),
  status: projectStatus("status").notNull().default("DRAFT"),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Project = typeof projects.$inferSelect;
export type NewProject = typeof projects.$inferInsert;

/**
 * Skills CMS. Separate status enum from `projectStatus` even though the
 * values are identical (DRAFT/PUBLISHED) — keeping them distinct avoids
 * any risk of a future change to one enum silently affecting the other,
 * and avoids touching the existing `projects` table/migration at all.
 */
export const skillStatus = pgEnum("skill_status", ["DRAFT", "PUBLISHED"]);

export const skillCategories = pgTable("skill_categories", {
  id: uuid("id").primaryKey().defaultRandom(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  /** Icon reference ("glyph:name", "brand:name", "asset:slug") or null for automatic. See src/lib/assets/icon-ref.ts. */
  icon: text("icon"),
  status: skillStatus("status").notNull().default("DRAFT"),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const skills = pgTable("skills", {
  id: uuid("id").primaryKey().defaultRandom(),
  categoryId: uuid("category_id")
    .notNull()
    .references(() => skillCategories.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  level: integer("level").notNull().default(50),
  /** Icon reference ("glyph:name", "brand:name", "asset:slug") or null for automatic. See src/lib/assets/icon-ref.ts. */
  icon: text("icon"),
  status: skillStatus("status").notNull().default("DRAFT"),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type SkillCategory = typeof skillCategories.$inferSelect;
export type NewSkillCategory = typeof skillCategories.$inferInsert;
export type Skill = typeof skills.$inferSelect;
export type NewSkill = typeof skills.$inferInsert;

/**
 * Testimonials. Separate status enum, same reasoning as skillStatus:
 * avoids any future change to one content type's enum silently
 * affecting another, and keeps each migration independently additive.
 */
export const testimonialStatus = pgEnum("testimonial_status", ["DRAFT", "PUBLISHED"]);

export const testimonials = pgTable("testimonials", {
  id: uuid("id").primaryKey().defaultRandom(),
  authorName: text("author_name").notNull(),
  authorRole: text("author_role").notNull(),
  authorCompany: text("author_company"),
  authorPhotoUrl: text("author_photo_url"),
  quote: text("quote").notNull(),
  rating: integer("rating").notNull().default(5),
  featured: boolean("featured").notNull().default(false),
  status: testimonialStatus("status").notNull().default("DRAFT"),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Testimonial = typeof testimonials.$inferSelect;
export type NewTestimonial = typeof testimonials.$inferInsert;

/**
 * Site owner profile: the person shown in the homepage hero. A singleton
 * (always id = 1, written via upsert) rather than a list, because there is
 * exactly one owner. Every text column is nullable on purpose: NULL means
 * "use the default from site-config", so the hero is never empty and a
 * fresh database needs no seed row.
 */
export const profile = pgTable("profile", {
  id: integer("id").primaryKey().default(1),
  displayName: text("display_name"),
  role: text("role"),
  tagline: text("tagline"),
  avatarUrl: text("avatar_url"),
  avatarAlt: text("avatar_alt"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Profile = typeof profile.$inferSelect;
export type NewProfile = typeof profile.$inferInsert;

/**
 * Site appearance: the look-and-feel choices an admin makes from
 * /admin/appearance. A singleton like `profile` (always id = 1, written via
 * upsert). Values are plain text validated by Zod and normalised on read
 * (see src/lib/appearance.ts), so adding a new theme or layout later needs
 * no migration. A fresh database needs no seed row: no row means defaults.
 */
export const siteSettings = pgTable("site_settings", {
  id: integer("id").primaryKey().default(1),
  theme: text("theme").notNull().default("default"),
  colorMode: text("color_mode").notNull().default("system"),
  showModeToggle: boolean("show_mode_toggle").notNull().default(true),
  accent: text("accent").notNull().default("blue"),
  components: text("components").notNull().default("glass"),
  heroLayout: text("hero_layout").notNull().default("split"),
  projectsLayout: text("projects_layout").notNull().default("grid"),
  skillsLayout: text("skills_layout").notNull().default("bars"),
  navStyle: text("nav_style").notNull().default("bar"),
  motion: text("motion").notNull().default("full"),
  showMarquee: boolean("show_marquee").notNull().default(true),
  showScrollProgress: boolean("show_scroll_progress").notNull().default(true),
  // Scroll behaviour (see src/lib/scroll.ts). "auto" means the template's own effect and indicator;
  // depth switches parallax and the self-drawing line on or off.
  scrollEffect: text("scroll_effect").notNull().default("auto"),
  scrollIndicator: text("scroll_indicator").notNull().default("auto"),
  scrollDepth: boolean("scroll_depth").notNull().default(true),
  // Website templates (see src/lib/appearance.ts). New optional page blocks default to OFF
  // and the template to "classic", so a database migrated to this version renders exactly as before.
  template: text("template").notNull().default("classic"),
  testimonialsLayout: text("testimonials_layout").notNull().default("grid"),
  showStats: boolean("show_stats").notNull().default(false),
  showCta: boolean("show_cta").notNull().default(false),
  showGallery: boolean("show_gallery").notNull().default(false),
  // Section order and visibility, kept per template so switching templates never loses an arrangement
  // (see src/lib/sections.ts). An empty object means every template uses its own default order.
  sectionConfig: jsonb("section_config").notNull().default({}),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type SiteSettings = typeof siteSettings.$inferSelect;
export type NewSiteSettings = typeof siteSettings.$inferInsert;

/**
 * The records of the optional page sections: Services, Pricing, Process and
 * FAQ. One table for all four because they are the same shape (a title, some
 * text, a few points, an optional icon and link) and a template shows them
 * differently; the `kind` says which section a row belongs to. The fields are
 * generic on purpose, and each admin page labels them for its own section
 * (for Pricing, `meta` is the price and `points` the included features).
 */
export const sectionKind = pgEnum("section_kind", ["SERVICE", "PRICING", "PROCESS", "FAQ"]);
export const sectionItemStatus = pgEnum("section_item_status", ["DRAFT", "PUBLISHED"]);

export const sectionItems = pgTable("section_items", {
  id: uuid("id").primaryKey().defaultRandom(),
  kind: sectionKind("kind").notNull(),
  title: text("title").notNull(),
  body: text("body").notNull().default(""),
  meta: text("meta"),
  points: text("points").array().notNull().default([]),
  /** An icon reference in the Asset Manager's format (glyph:, brand: or asset:); null means the template's own mark. */
  icon: text("icon"),
  ctaLabel: text("cta_label"),
  ctaUrl: text("cta_url"),
  /** Pricing: the recommended plan. Service: the card shown first and larger where a template makes one stand out. */
  highlighted: boolean("highlighted").notNull().default(false),
  status: sectionItemStatus("status").notNull().default("DRAFT"),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/**
 * A saved copy of one template's setup, made with "Duplicate" in the Template
 * Manager. A template's design (colours, type, layouts) lives in code, so a
 * preset does not hold a new design: it holds the choices an admin can make on
 * top of one base template (the page blocks, the navigation, projects and
 * skills layouts, and the order and visibility of its sections) under a name.
 * Applying a preset sets the base template and those choices in one step.
 */
export const templatePresets = pgTable("template_presets", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  baseTemplate: text("base_template").notNull(),
  /** The Appearance fields a preset carries (see src/lib/template-presets.ts); validated when read. */
  settings: jsonb("settings").notNull().default({}),
  /** The base template's section order and hidden list; validated when read. */
  arrangement: jsonb("arrangement").notNull().default({}),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type TemplatePreset = typeof templatePresets.$inferSelect;
export type NewTemplatePreset = typeof templatePresets.$inferInsert;

export type SectionItem = typeof sectionItems.$inferSelect;
export type NewSectionItem = typeof sectionItems.$inferInsert;

/**
 * Editable site copy: one row per text the admin has changed from its
 * default. The keys and defaults live in src/lib/copy (the registry), so a
 * text with no row simply shows its default and adding a new editable text
 * needs no migration. Resetting a text deletes its row.
 */
export const siteCopy = pgTable("site_copy", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type SiteCopyRow = typeof siteCopy.$inferSelect;

/**
 * Experience and education timeline entries. Separate enums from the other
 * content types for the same reason as skillStatus and testimonialStatus.
 */
export const timelineKind = pgEnum("timeline_kind", ["EXPERIENCE", "EDUCATION"]);
export const timelineStatus = pgEnum("timeline_status", ["DRAFT", "PUBLISHED"]);

export const timelineEntries = pgTable("timeline_entries", {
  id: uuid("id").primaryKey().defaultRandom(),
  kind: timelineKind("kind").notNull(),
  title: text("title").notNull(),
  organization: text("organization").notNull(),
  /** Free text such as "2023 to Present", so any date style or language works. */
  period: text("period").notNull(),
  description: text("description").notNull().default(""),
  highlights: text("highlights").array().notNull().default([]),
  status: timelineStatus("status").notNull().default("DRAFT"),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type TimelineEntryRow = typeof timelineEntries.$inferSelect;
export type NewTimelineEntry = typeof timelineEntries.$inferInsert;

/** Raw bytes in a bytea column, as a plain Uint8Array in code. */
const bytea = customType<{ data: Uint8Array; driverData: Buffer }>({
  dataType: () => "bytea",
  toDriver: (value) => Buffer.from(value),
  fromDriver: (value) => new Uint8Array(value),
});

/**
 * The Asset Manager: pictures the owner adds for use as icons, illustrations
 * and patterns. An SVG is stored as the cleaned markup that
 * src/lib/assets/svg-sanitize.ts produced, never as the file that was uploaded;
 * a PNG is stored as the bytes src/lib/assets/png.ts wrote. Only PUBLISHED
 * assets reach visitors.
 */
export const assetKind = pgEnum("asset_kind", ["SVG", "PNG"]);
export const assetStatus = pgEnum("asset_status", ["DRAFT", "PUBLISHED"]);

export const visualAssets = pgTable("visual_assets", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  kind: assetKind("kind").notNull(),
  status: assetStatus("status").notNull().default("DRAFT"),
  /** One of ASSET_CATEGORIES (src/lib/assets/meta.ts), checked on write. */
  category: text("category").notNull().default("icon"),
  tags: text("tags").array().notNull().default([]),
  /** Where the file came from and under what licence, so the credit is never lost. */
  license: text("license").notNull().default(""),
  sourceNote: text("source_note").notNull().default(""),
  /** SVG only: the cleaned markup. */
  markup: text("markup"),
  /** PNG only: the validated bytes. */
  data: bytea("data"),
  width: integer("width").notNull(),
  height: integer("height").notNull(),
  byteLength: integer("byte_length").notNull(),
  /** SVG only: nothing is painted in a fixed colour, so it follows the theme. */
  themeable: boolean("themeable").notNull().default(false),
  colors: text("colors").array().notNull().default([]),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/** The last few contents of an asset, so a bad replacement can be undone. */
export const assetVersions = pgTable("asset_versions", {
  id: uuid("id").primaryKey().defaultRandom(),
  assetId: uuid("asset_id")
    .notNull()
    .references(() => visualAssets.id, { onDelete: "cascade" }),
  version: integer("version").notNull(),
  markup: text("markup"),
  data: bytea("data"),
  width: integer("width").notNull(),
  height: integer("height").notNull(),
  byteLength: integer("byte_length").notNull(),
  themeable: boolean("themeable").notNull().default(false),
  colors: text("colors").array().notNull().default([]),
  note: text("note").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type VisualAsset = typeof visualAssets.$inferSelect;
export type NewVisualAsset = typeof visualAssets.$inferInsert;
export type AssetVersion = typeof assetVersions.$inferSelect;
