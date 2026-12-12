import { COPY_FIELDS, type SiteCopy } from "@/lib/copy/registry";
import { fill } from "@/lib/copy/format";
import { normalizeCopyValue, validateCopyValue } from "@/lib/copy/validate";
import { siteConfig } from "@/lib/site-config";

/** The profile values every text may reference: {name}, {role} and {tagline}. ({brand} comes from the copy itself.) */
export interface CopyProfileVariables {
  name: string;
  role: string;
  tagline: string;
}

/** What the profile says until the admin saves one. Used when the database cannot be read. */
export const DEFAULT_PROFILE_VARIABLES: CopyProfileVariables = {
  name: siteConfig.name,
  role: siteConfig.role,
  tagline: siteConfig.tagline,
};

/**
 * The raw text of every field: the stored override when there is a valid
 * one, otherwise the default. A stored value that fails today's rules (a
 * limit was tightened, or a row was edited by hand in the database) falls back
 * to the default instead of reaching the page, so a bad row can never put an
 * unsafe link or an oversized string in front of visitors.
 */
export function rawCopyValues(overrides: Readonly<Record<string, string>>): Record<string, string> {
  const raw: Record<string, string> = {};
  for (const field of COPY_FIELDS) {
    const stored = overrides[field.key];
    const usable = stored !== undefined && normalizeCopyValue(field, stored) === stored && validateCopyValue(field, stored) === null;
    raw[field.key] = usable ? stored : field.default;
  }
  return raw;
}

/**
 * Resolves the stored overrides and the profile into the texts components
 * read. Placeholders for the brand, name, role and tagline are filled here;
 * the ones that depend on the visitor's data ({year}, {count}, {focus} and so
 * on) stay in the text for the component to fill with `fill()`.
 */
export function buildCopy(overrides: Readonly<Record<string, string>>, profile: CopyProfileVariables): SiteCopy {
  const raw = rawCopyValues(overrides);
  const variables = { ...profile, brand: raw["brand.name"] };

  const grouped: Record<string, Record<string, string>> = {};
  for (const field of COPY_FIELDS) {
    const [group, name] = field.key.split(".");
    grouped[group] ??= {};
    grouped[group][name] = fill(raw[field.key], variables);
  }

  // The registry that defines every key also defines the SiteCopy type, so a
  // loop over that registry produces exactly that shape.
  return grouped as unknown as SiteCopy;
}

/** What the site says before the admin changes anything. */
export const DEFAULT_COPY: SiteCopy = buildCopy({}, DEFAULT_PROFILE_VARIABLES);
