/**
 * Types for the editable site copy: every sentence, label and link a visitor
 * can read that is not already a database record (projects, skills,
 * testimonials, experience). The admin edits them on /admin/content.
 */

/**
 * How a field is edited and checked.
 * - line: one line of text
 * - text: one paragraph (no line breaks)
 * - paragraphs: several paragraphs separated by a blank line
 * - url: an https:// link
 * - email: an e-mail address
 * - phone: an international phone number
 * - language: a BCP 47 language code such as "en" or "id"
 * - locale: an Open Graph locale such as "en_US"
 */
export type CopyKind = "line" | "text" | "paragraphs" | "url" | "email" | "phone" | "language" | "locale";

export interface CopyField {
  /** "group.name". The part before the dot is the group the component reads it from. */
  key: string;
  /** What the admin sees as the field's name. */
  label: string;
  /** Where the text appears and anything worth knowing before editing it. */
  hint?: string;
  /** What the site says until the admin changes it. May contain placeholders such as {brand}. */
  default: string;
  kind: CopyKind;
  /** Longest value accepted, in characters. */
  max: number;
  /** Placeholders the text may contain, written as {name}. Any other {word} is rejected. */
  tokens?: readonly string[];
  /** Blank is allowed and hides the text. Without this, blank is rejected. */
  optional?: boolean;
  /** Key of a heading field. This value must then be a phrase that appears inside that heading. */
  within?: string;
}

export interface CopyGroup {
  id: string;
  label: string;
  description: string;
  fields: readonly CopyField[];
}
