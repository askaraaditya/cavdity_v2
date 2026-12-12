import { BRANDS, GLYPHS, type BrandName, type GlyphName } from "@/components/icons/registry";

/**
 * An icon reference is the one short string stored next to a skill or a skill
 * category to say which icon it wears:
 *
 *   glyph:<name>   a built-in line icon      (glyph:microcontroller)
 *   brand:<name>   a technology logo         (brand:react)
 *   asset:<slug>   a file from the Asset Manager (asset:my-sensor)
 *   (empty)        automatic: the site picks one from the name, or none
 *
 * Nothing here reads the database. A reference is only ever a name looked up in
 * a fixed table or a slug looked up in the Asset Manager, never markup.
 */

export type IconRef =
  | { kind: "glyph"; name: GlyphName }
  | { kind: "brand"; name: BrandName }
  | { kind: "asset"; slug: string };

export const ICON_REF_MAX = 80;
/** Lower-case letters, digits and single hyphens; the same shape as an asset slug. */
export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const REF_PATTERN = /^(glyph|brand|asset):([a-z0-9]+(?:-[a-z0-9]+)*)$/;

export function formatIconRef(ref: IconRef): string {
  return ref.kind === "asset" ? `asset:${ref.slug}` : `${ref.kind}:${ref.name}`;
}

/** Reads a stored value. Anything that is not a known built-in or a well-formed slug gives null. */
export function parseIconRef(value: string | null | undefined): IconRef | null {
  if (!value || value.length > ICON_REF_MAX) return null;
  const match = REF_PATTERN.exec(value);
  const kind = match?.[1];
  const name = match?.[2];
  if (!kind || !name) return null;
  if (kind === "glyph") return Object.hasOwn(GLYPHS, name) ? { kind, name: name as GlyphName } : null;
  if (kind === "brand") return Object.hasOwn(BRANDS, name) ? { kind, name: name as BrandName } : null;
  return { kind: "asset", slug: name };
}

/** True for an empty value (automatic) or a reference parseIconRef accepts. */
export function isValidIconRefInput(value: string): boolean {
  return value === "" || parseIconRef(value) !== null;
}

/** Names people write for a technology, reduced to letters and digits, mapped to the logo that exists for it. */
const BRAND_ALIASES = {
  html: "html5", html5: "html5", css: "css", css3: "css", sass: "sass", scss: "sass",
  tailwind: "tailwindcss", tailwindcss: "tailwindcss", javascript: "javascript", js: "javascript", es6: "javascript",
  typescript: "typescript", ts: "typescript", react: "react", reactjs: "react", next: "nextjs", nextjs: "nextjs",
  vue: "vuejs", vuejs: "vuejs", angular: "angular", angularjs: "angular", node: "nodejs", nodejs: "nodejs",
  express: "express", expressjs: "express", nest: "nestjs", nestjs: "nestjs", python: "python", django: "django",
  fastapi: "fastapi", flask: "flask", php: "php", laravel: "laravel", codeigniter: "codeigniter", java: "java",
  spring: "spring", springboot: "spring", c: "c", cpp: "cplusplus", cplusplus: "cplusplus", net: "dotnet", dotnet: "dotnet",
  go: "go", golang: "go", rust: "rust", swift: "swift", kotlin: "kotlin", dart: "dart", flutter: "flutter",
  postgres: "postgresql", postgresql: "postgresql", mysql: "mysql", sqlite: "sqlite", mongo: "mongodb", mongodb: "mongodb",
  redis: "redis", firebase: "firebase", supabase: "supabase", docker: "docker", git: "git", github: "github",
  linux: "linux", bash: "bash", arduino: "arduino", graphql: "graphql", vercel: "vercel", cloudflare: "cloudflare",
  gcp: "googlecloud", googlecloud: "googlecloud", figma: "figma", framer: "framer", prisma: "prisma",
  githubactions: "githubactions", npm: "npm", vite: "vite", postman: "postman", raspberrypi: "raspberrypi",
  mqtt: "mqtt", pytorch: "pytorch", tensorflow: "tensorflow", opencv: "opencv", blender: "blender", kicad: "kicad",
  autodesk: "autodesk", siemens: "siemens", openapi: "openapi", jupyter: "jupyter", pandas: "pandas", numpy: "numpy",
} as const satisfies Record<string, BrandName>;

/** Everyday words that are also a technology. They count only when they are the whole name ("Node", "Express"), never one word of a longer one ("Express delivery"). */
const AMBIGUOUS_WORDS: ReadonlySet<string> = new Set(["next", "nest", "node", "spring", "express", "net"]);

/**
 * The logo for a skill written by its name ("Next.js", "HTML5 & CSS3",
 * "JavaScript (ES2024)"), or null when the name matches none. The whole name is
 * tried first, then each word in turn, so "HTML5 & CSS3" finds HTML5.
 */
export function autoBrandFor(skillName: string): BrandName | null {
  const withoutNotes = skillName
    .replace(/\(.*?\)/g, " ")
    .toLowerCase()
    .replace(/c\+\+/g, "cpp")
    .replace(/([cf])#/g, "$1sharp");
  const whole = withoutNotes.replace(/[^a-z0-9]/g, "");
  const lookup = (key: string): BrandName | null => (Object.hasOwn(BRAND_ALIASES, key) ? BRAND_ALIASES[key as keyof typeof BRAND_ALIASES] : null);
  const direct = lookup(whole);
  if (direct) return direct;
  for (const word of withoutNotes.split(/[^a-z0-9]+/)) {
    if (word.length < 3 || AMBIGUOUS_WORDS.has(word)) continue;
    const hit = lookup(word);
    if (hit) return hit;
  }
  return null;
}

/** Words in a category title and the built-in icon that suits them, most specific first. */
const CATEGORY_RULES: ReadonlyArray<readonly [RegExp, GlyphName]> = [
  [/embedded|firmware|iot|hardware|electronic|microcontroller/i, "microcontroller"],
  [/automation|plc|industrial|control/i, "automation"],
  [/instrument|sensor|measure/i, "sensor"],
  [/robot/i, "robotics"],
  [/machine learning|\bai\b|artificial|data science/i, "machine-learning"],
  [/database|\bsql\b|storage/i, "database"],
  [/cloud|devops|deploy|infrastructure/i, "cloud"],
  [/backend|back-end|\bapis?\b|server/i, "server"],
  [/front|interface|\bui\b|\bux\b|web/i, "code-editor"],
  [/design|visual|graphic|creative|brand/i, "graphic-design"],
  [/test|quality|\bqa\b/i, "checklist"],
  [/tool/i, "tools"],
];

/** Words in a skill name that have no logo of their own, and the built-in icon that suits them. */
const SKILL_RULES: ReadonlyArray<readonly [RegExp, GlyphName]> = [
  [/embedded|firmware|microcontroller/i, "microcontroller"],
  [/plc|automation/i, "plc"],
  [/iot|instrument|sensor|measure/i, "sensor"],
  [/\bci\b|\bcd\b|pipeline/i, "automation"],
  [/\brest\b|\bapis?\b|graphql/i, "api"],
  [/machine learning|\bai\b/i, "machine-learning"],
  [/database|\bsql\b/i, "database"],
  [/design system|component library/i, "layers"],
  [/brand|identity|logo/i, "pen-tool"],
  [/typograph|\bfonts?\b/i, "typography"],
  [/test|\bqa\b/i, "checklist"],
];

/**
 * A built-in icon for a skill whose name has no technology logo ("REST API
 * Design", "PLC Programming", "Brand Identity"), or null. Tried only after
 * autoBrandFor finds nothing.
 */
export function autoSkillGlyphFor(skillName: string): GlyphName | null {
  for (const [pattern, glyph] of SKILL_RULES) {
    if (pattern.test(skillName)) return glyph;
  }
  return null;
}

/** A built-in icon for a category written by its title, or null. */
export function autoGlyphFor(categoryTitle: string): GlyphName | null {
  for (const [pattern, glyph] of CATEGORY_RULES) {
    if (pattern.test(categoryTitle)) return glyph;
  }
  return null;
}
