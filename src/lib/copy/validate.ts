import { COPY_FIELDS, copyFieldFor } from "@/lib/copy/registry";
import type { CopyField } from "@/lib/copy/types";
import { placeholdersIn } from "@/lib/copy/format";

/**
 * Checks for every kind of editable text. The server action is the authority;
 * the admin form runs the same functions so a mistake is shown while typing.
 * Rendering is safe regardless (React escapes text), so these checks exist to
 * keep the site correct: links that work, lengths that fit, codes that browsers
 * accept, and no look-alike control characters.
 */

/** Control characters except tab and newline, the delete character, and bidirectional overrides used to disguise text. */
const UNSAFE_CHARACTERS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F‪-‮⁦-⁩]/g;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^\+?[0-9][0-9\s().-]{5,28}$/;
const LANGUAGE_PATTERN = /^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$/;
const LOCALE_PATTERN = /^[a-z]{2,3}_[A-Z]{2}$/;
const MIN_PHONE_DIGITS = 7;
const MAX_PHONE_DIGITS = 15;

/** Tidies what was typed: unified line breaks, no unsafe characters, trimmed ends. */
export function normalizeCopyValue(field: CopyField, raw: string): string {
  const unified = raw.replace(/\r\n?/g, "\n").replace(UNSAFE_CHARACTERS, "").replace(/\t/g, " ");
  if (field.kind === "paragraphs") {
    return unified
      .split("\n")
      .map((line) => line.trimEnd())
      .join("\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
  }
  return unified.trim();
}

function isHttpsUrl(value: string): boolean {
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

function kindError(field: CopyField, value: string): string | null {
  switch (field.kind) {
    case "line":
    case "text":
      return value.includes("\n") ? "Use a single line here. Line breaks are not allowed." : null;
    case "paragraphs":
      return null;
    case "url":
      return isHttpsUrl(value) ? null : "Enter a full link that starts with https://";
    case "email":
      return EMAIL_PATTERN.test(value) ? null : "Enter a valid e-mail address.";
    case "phone": {
      const digits = value.replace(/\D/g, "").length;
      return PHONE_PATTERN.test(value) && digits >= MIN_PHONE_DIGITS && digits <= MAX_PHONE_DIGITS
        ? null
        : "Enter a phone number with its country code, for example +62 812 3456 7890.";
    }
    case "language":
      return LANGUAGE_PATTERN.test(value) ? null : "Use a language code such as en, id or pt-BR.";
    case "locale":
      return LOCALE_PATTERN.test(value) ? null : "Use a locale such as en_US or id_ID.";
  }
}

function placeholderError(field: CopyField, value: string): string | null {
  const allowed = field.tokens ?? [];
  const unknown = placeholdersIn(value).filter((name) => !allowed.includes(name));
  if (unknown.length === 0) return null;
  const list = unknown.map((name) => `{${name}}`).join(", ");
  return allowed.length === 0
    ? `${list} is not a placeholder this text understands. Remove the braces.`
    : `${list} is not a known placeholder here. You can use: ${allowed.map((name) => `{${name}}`).join(", ")}.`;
}

/**
 * The problem with an already-normalised value, or null when it is fine.
 * Only the rules that depend on the one value are checked here; the rule that
 * a highlight must sit inside its heading needs two values (see validateCopyValues).
 */
export function validateCopyValue(field: CopyField, value: string): string | null {
  if (value === "") return field.optional ? null : "This cannot be empty. Use Reset to go back to the default text.";
  if (value.length > field.max) return `Keep this to ${field.max} characters or fewer (now ${value.length}).`;
  return kindError(field, value) ?? placeholderError(field, value);
}

export interface CopyValidation {
  /** Normalised values for every field, missing ones filled with the default. */
  values: Record<string, string>;
  /** Messages keyed by field key. Empty when everything is valid. */
  errors: Record<string, string>;
}

/**
 * Normalises and checks a whole submission. Keys the site does not know are
 * ignored, and a field that was not submitted keeps its default, so a
 * hand-made request can never write anything outside the registry.
 */
export function validateCopyValues(input: Readonly<Record<string, string>>): CopyValidation {
  const values: Record<string, string> = {};
  const errors: Record<string, string> = {};

  for (const field of COPY_FIELDS) {
    const submitted = input[field.key];
    values[field.key] = typeof submitted === "string" ? normalizeCopyValue(field, submitted) : field.default;
  }

  for (const field of COPY_FIELDS) {
    const problem = validateCopyValue(field, values[field.key]);
    if (problem) {
      errors[field.key] = problem;
      continue;
    }
    if (field.within && values[field.key] !== "") {
      const heading = values[field.within] ?? "";
      if (!heading.includes(values[field.key])) {
        const headingField = copyFieldFor(field.within);
        errors[field.key] = `These words must appear in the ${headingField?.label.toLowerCase() ?? "heading"} exactly as written. Copy them from it, or leave this blank.`;
      }
    }
  }

  return { values, errors };
}
