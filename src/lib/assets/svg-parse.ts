import { ASSET_LIMITS } from "@/lib/assets/limits";
import type { SvgElementNode, SvgIssue, SvgNode } from "@/lib/assets/svg-tree";

/**
 * A strict, small XML reader for SVG source. It never expands entities,
 * never follows a reference and never evaluates anything: it turns text into a
 * tree or reports exactly why it cannot.
 *
 * Rejected outright (an error, nothing is kept):
 *   - DOCTYPE and ENTITY declarations (the doorway to entity-expansion attacks)
 *   - CDATA sections and processing instructions other than the XML declaration
 *   - control characters, unquoted or `<`-containing attribute values
 *   - entities other than &amp; &lt; &gt; &quot; &apos; and numeric references
 *   - more than one root, text outside the root, unbalanced tags
 *   - documents past the element, depth and size limits
 */

export interface ParseResult {
  root: SvgElementNode | null;
  issues: SvgIssue[];
}

const NAME = /[A-Za-z_][\w:.-]*/y;
const CONTROL_CHARACTERS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F]/;
const NAMED_ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
const ENTITY = /&(?:#x([0-9a-fA-F]{1,6})|#(\d{1,7})|([a-zA-Z]+));/g;

function lineAt(source: string, index: number): number {
  let line = 1;
  for (let position = 0; position < index && position < source.length; position += 1) {
    if (source.charCodeAt(position) === 10) line += 1;
  }
  return line;
}

class ParseFailure extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly index: number,
  ) {
    super(message);
  }
}

/**
 * Decodes the five predefined entities and numeric references; anything else
 * fails. Decoding is a single pass: a decoded "&amp;lt;" stays the four
 * characters "&lt;" and is never read as markup again.
 */
function decodeEntities(value: string, index: number): string {
  if (!value.includes("&")) return value;
  if (value.replace(ENTITY, "").includes("&")) {
    throw new ParseFailure("bad-entity", 'A stray "&" must be written as &amp;.', index);
  }
  return value.replace(ENTITY, (match, hex: string | undefined, decimal: string | undefined, named: string | undefined) => {
    if (named !== undefined) {
      const replacement = NAMED_ENTITIES[named];
      if (replacement === undefined) {
        throw new ParseFailure("unknown-entity", `The entity &${named}; is not supported. Only &amp; &lt; &gt; &quot; &apos; and numeric references are.`, index);
      }
      return replacement;
    }
    const codePoint = hex !== undefined ? Number.parseInt(hex, 16) : Number.parseInt(decimal ?? "", 10);
    const allowedControl = codePoint === 9 || codePoint === 10 || codePoint === 13;
    const surrogate = codePoint >= 0xd800 && codePoint <= 0xdfff;
    if (!Number.isFinite(codePoint) || codePoint > 0x10ffff || surrogate || (codePoint < 32 && !allowedControl) || codePoint === 0x7f) {
      throw new ParseFailure("bad-character-reference", `The character reference ${match} is not a valid character.`, index);
    }
    return String.fromCodePoint(codePoint);
  });
}

interface OpenTag {
  name: string;
  attrs: Record<string, string>;
  selfClosing: boolean;
  /** Index just past the closing ">". */
  end: number;
}

function readOpenTag(source: string, start: number): OpenTag {
  NAME.lastIndex = start + 1;
  const nameMatch = NAME.exec(source);
  if (!nameMatch) throw new ParseFailure("bad-tag", 'Expected an element name after "<".', start);
  const name = nameMatch[0];
  let position = NAME.lastIndex;
  const attrs: Record<string, string> = {};

  for (;;) {
    while (position < source.length && /\s/.test(source.charAt(position))) position += 1;
    if (position >= source.length) throw new ParseFailure("unterminated-tag", `The <${name}> tag is never closed.`, start);
    const char = source.charAt(position);
    if (char === ">") return { name, attrs, selfClosing: false, end: position + 1 };
    if (char === "/" && source.charAt(position + 1) === ">") return { name, attrs, selfClosing: true, end: position + 2 };

    NAME.lastIndex = position;
    const attributeMatch = NAME.exec(source);
    if (!attributeMatch || attributeMatch.index !== position) throw new ParseFailure("bad-attribute", `Unexpected character "${char}" inside the <${name}> tag.`, position);
    const attributeName = attributeMatch[0];
    position = NAME.lastIndex;
    while (position < source.length && /\s/.test(source.charAt(position))) position += 1;
    if (source.charAt(position) !== "=") throw new ParseFailure("bad-attribute", `The attribute "${attributeName}" has no value. Write it as ${attributeName}="…".`, position);
    position += 1;
    while (position < source.length && /\s/.test(source.charAt(position))) position += 1;
    const quote = source.charAt(position);
    if (quote !== '"' && quote !== "'") throw new ParseFailure("unquoted-attribute", `The value of "${attributeName}" must be in quotes.`, position);
    const close = source.indexOf(quote, position + 1);
    if (close === -1) throw new ParseFailure("unterminated-attribute", `The value of "${attributeName}" is never closed.`, position);
    const raw = source.slice(position + 1, close);
    if (raw.includes("<")) throw new ParseFailure("bad-attribute", `The value of "${attributeName}" contains "<".`, position);
    if (Object.hasOwn(attrs, attributeName)) throw new ParseFailure("duplicate-attribute", `The attribute "${attributeName}" appears twice on <${name}>.`, position);
    attrs[attributeName] = decodeEntities(raw, position);
    position = close + 1;
  }
}

export function parseXml(input: string): ParseResult {
  const issues: SvgIssue[] = [];
  const source = input.replace(/^\ufeff/, "");

  try {
    if (CONTROL_CHARACTERS.test(source)) {
      throw new ParseFailure("control-characters", "The file contains control characters. It does not look like text.", 0);
    }

    let root: SvgElementNode | null = null;
    let elementCount = 0;
    const stack: SvgElementNode[] = [];
    let index = 0;

    const addText = (raw: string, at: number) => {
      if (raw.length === 0) return;
      const text = decodeEntities(raw, at);
      const parent = stack[stack.length - 1];
      if (!parent) {
        if (text.trim() !== "") throw new ParseFailure("text-outside-root", "There is text outside the <svg> element.", at);
        return;
      }
      parent.children.push({ type: "text", text });
    };

    while (index < source.length) {
      const open = source.indexOf("<", index);
      if (open === -1) {
        addText(source.slice(index), index);
        break;
      }
      if (open > index) addText(source.slice(index, open), index);

      if (source.startsWith("<!--", open)) {
        const end = source.indexOf("-->", open + 4);
        if (end === -1) throw new ParseFailure("unterminated-comment", "A comment is never closed.", open);
        index = end + 3;
        continue;
      }
      if (source.startsWith("<![CDATA[", open)) {
        throw new ParseFailure("cdata", "CDATA sections are not allowed. Write the text normally.", open);
      }
      if (source.startsWith("<!", open)) {
        throw new ParseFailure("doctype", "DOCTYPE and entity declarations are not allowed.", open);
      }
      if (source.startsWith("<?", open)) {
        const end = source.indexOf("?>", open + 2);
        if (end === -1) throw new ParseFailure("unterminated-instruction", "A processing instruction is never closed.", open);
        if (!/^<\?xml[\s?]/i.test(source.slice(open, end + 2)) || root !== null || stack.length > 0) {
          throw new ParseFailure("processing-instruction", "Processing instructions (such as xml-stylesheet) are not allowed.", open);
        }
        index = end + 2;
        continue;
      }
      if (source.startsWith("</", open)) {
        const closing = /^<\/([A-Za-z_][\w:.-]*)\s*>/.exec(source.slice(open, open + 200));
        if (!closing) throw new ParseFailure("bad-closing-tag", "A closing tag is malformed.", open);
        const current = stack.pop();
        if (!current || current.name !== closing[1]) {
          throw new ParseFailure("mismatched-tag", `The closing tag </${closing[1]}> does not match ${current ? `<${current.name}>` : "any open element"}.`, open);
        }
        index = open + closing[0].length;
        continue;
      }

      const tag = readOpenTag(source, open);
      elementCount += 1;
      if (elementCount > ASSET_LIMITS.maxElements) {
        throw new ParseFailure("too-many-elements", `The file has more than ${ASSET_LIMITS.maxElements} elements. Simplify the artwork.`, open);
      }
      const node: SvgElementNode = { type: "element", name: tag.name, attrs: tag.attrs, children: [], line: lineAt(source, open) };
      const parent = stack[stack.length - 1];
      if (parent) {
        parent.children.push(node);
      } else if (root === null) {
        root = node;
      } else {
        throw new ParseFailure("multiple-roots", "There is more than one top-level element. An SVG has exactly one <svg>.", open);
      }
      if (!tag.selfClosing) {
        stack.push(node);
        if (stack.length > ASSET_LIMITS.maxDepth) {
          throw new ParseFailure("too-deep", `Elements are nested more than ${ASSET_LIMITS.maxDepth} levels deep.`, open);
        }
      }
      index = tag.end;
    }

    const unclosed = stack[stack.length - 1];
    if (unclosed) throw new ParseFailure("unclosed-element", `The <${unclosed.name}> element on line ${unclosed.line} is never closed.`, source.length);
    if (!root) throw new ParseFailure("empty", "No SVG element was found.", 0);
    return { root, issues };
  } catch (error) {
    if (error instanceof ParseFailure) {
      issues.push({ level: "error", code: error.code, message: error.message, line: lineAt(source, error.index) });
      return { root: null, issues };
    }
    throw error;
  }
}

/** Walks every element of a tree, depth first. */
export function walkElements(node: SvgNode, visit: (element: SvgElementNode) => void): void {
  if (node.type !== "element") return;
  visit(node);
  for (const child of node.children) walkElements(child, visit);
}
