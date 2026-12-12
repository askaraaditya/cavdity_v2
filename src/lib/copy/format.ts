/**
 * Pure helpers for turning editable copy into what a component draws.
 * Nothing here touches the database, so client components may import it.
 */

/** Values a text may reference with {name}. Numbers are written as given. */
export type CopyVariables = Readonly<Record<string, string | number>>;

const PLACEHOLDER = /\{([A-Za-z]+)\}/g;

/**
 * Replaces {name} with the matching value. A placeholder without a value is
 * left exactly as typed, so a typo shows up on the page instead of silently
 * vanishing. The replacement is plain text; React escapes it when drawn.
 */
export function fill(template: string, variables: CopyVariables): string {
  return template.replace(PLACEHOLDER, (match, name: string) =>
    Object.prototype.hasOwnProperty.call(variables, name) ? String(variables[name]) : match,
  );
}

/** The placeholder names a text uses, without braces. */
export function placeholdersIn(text: string): string[] {
  return Array.from(text.matchAll(PLACEHOLDER), (match) => match[1]);
}

/** Splits a multi-paragraph text on blank lines and drops empty paragraphs. */
export function splitParagraphs(text: string): string[] {
  return text
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
}

/** "+62 812-3456 7890" becomes "6281234567890", the form wa.me links use. */
export function phoneDigits(phone: string): string {
  return phone.replace(/\D/g, "");
}

/** A WhatsApp chat link for the number, or null when the number has no digits. */
export function whatsappHref(phone: string): string | null {
  const digits = phoneDigits(phone);
  return digits ? `https://wa.me/${digits}` : null;
}

/** A mailto link for an address already validated as an e-mail address. */
export function mailtoHref(email: string): string {
  return `mailto:${email}`;
}

/** Comma-separated keywords as a clean list. */
export function splitKeywords(text: string): string[] {
  return text
    .split(",")
    .map((keyword) => keyword.trim())
    .filter(Boolean);
}
