/**
 * Loads and matches the list of text that is set in a style no font face provides, and that the site owner has approved
 * (scripts/font-exceptions.json). The browser slants such text itself (a synthetic italic). The list is closed: an entry names the
 * template, the family, the weight, the element and the text, and a use that differs in any of them is not covered. The quality gate
 * (tests/quality/sweep.spec.ts and tests/quality/font-exceptions.spec.ts) fails on every synthetic italic that is not listed here, and on a
 * listed one that no longer occurs on the page.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";

export const EXCEPTIONS_FILE = join("scripts", "font-exceptions.json");

const REQUIRED_TEXT_FIELDS = ["id", "template", "family", "fontStyle", "element", "textStartsWith", "reason", "evidence"];

/**
 * @typedef {object} SyntheticItalicException
 * @property {string} id
 * @property {string} template
 * @property {string} family  the name the font stack uses, for example "Yellowtail"
 * @property {"italic"} fontStyle
 * @property {number} fontWeight
 * @property {string} element  tag and first class, as the findings name it
 * @property {string} textStartsWith
 * @property {string} reason
 * @property {string} evidence
 */

/**
 * @typedef {object} UncoveredFaceLike
 * @property {string} family
 * @property {string} style
 * @property {number} weight
 * @property {string} element
 * @property {string} text
 */

/**
 * Reads the list and checks its shape, so a mistake in the file fails here with the entry named instead of silently covering nothing.
 * @param {string} [root] the project folder
 * @returns {{ approval: { by: string, on: string, decision: string }, exceptions: SyntheticItalicException[] }}
 */
export function loadSyntheticItalicExceptions(root = process.cwd()) {
  const file = JSON.parse(readFileSync(join(root, EXCEPTIONS_FILE), "utf8"));
  const section = file.syntheticItalic;
  if (!section || !Array.isArray(section.exceptions)) throw new Error(`${EXCEPTIONS_FILE}: "syntheticItalic.exceptions" is missing`);
  const approval = section.approval;
  for (const field of ["by", "on", "decision"]) {
    if (typeof approval?.[field] !== "string" || approval[field].length === 0) throw new Error(`${EXCEPTIONS_FILE}: approval.${field} is missing`);
  }
  const ids = new Set();
  for (const entry of section.exceptions) {
    for (const field of REQUIRED_TEXT_FIELDS) {
      if (typeof entry[field] !== "string" || entry[field].length === 0) throw new Error(`${EXCEPTIONS_FILE}: ${entry.id ?? "an entry"} has no "${field}"`);
    }
    if (entry.fontStyle !== "italic") throw new Error(`${EXCEPTIONS_FILE}: ${entry.id} is not an italic (only synthetic italics are covered)`);
    if (!Number.isInteger(entry.fontWeight) || entry.fontWeight < 1 || entry.fontWeight > 1000) throw new Error(`${EXCEPTIONS_FILE}: ${entry.id} has no valid fontWeight`);
    if (ids.has(entry.id)) throw new Error(`${EXCEPTIONS_FILE}: ${entry.id} is listed twice`);
    ids.add(entry.id);
  }
  return { approval, exceptions: section.exceptions };
}

/**
 * The entry that covers this use, or undefined. Every field has to match; there are no patterns and no "any template".
 * @param {SyntheticItalicException[]} exceptions
 * @param {string} template
 * @param {UncoveredFaceLike} face
 * @returns {SyntheticItalicException | undefined}
 */
export function matchSyntheticItalic(exceptions, template, face) {
  return exceptions.find(
    (entry) =>
      entry.template === template &&
      entry.family === face.family &&
      entry.fontStyle === face.style &&
      entry.fontWeight === face.weight &&
      entry.element === face.element &&
      face.text.startsWith(entry.textStartsWith),
  );
}
