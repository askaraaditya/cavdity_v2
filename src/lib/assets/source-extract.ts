import { ASSET_LIMITS } from "@/lib/assets/limits";
import type { SvgIssue } from "@/lib/assets/svg-tree";

/**
 * Pulls the picture out of a React (.jsx, .tsx) or Vue (.vue) component.
 *
 * The component is READ AS TEXT AND NEVER RUN. No import is followed, nothing is
 * evaluated, no function is called. The first <svg> element is parsed with a
 * small parser of our own into plain XML text, and that text then goes through
 * the same sanitiser as an uploaded .svg file. Anything the component computes
 * at runtime (props, state, loops, conditions, translations) has no value
 * without running the code, so it is dropped and listed as a warning; what is
 * written out literally is kept.
 */

export type SourceSyntax = "svg" | "jsx" | "vue";

export type ExtractResult =
  | { ok: true; svg: string; syntax: SourceSyntax; notes: SvgIssue[] }
  | { ok: false; issues: SvgIssue[] };

/** Attributes whose camelCase spelling is the SVG spelling. Every other camelCase prop becomes kebab-case. */
const KEEP_CASE = new Set([
  "viewBox", "preserveAspectRatio", "gradientUnits", "gradientTransform", "patternUnits", "patternContentUnits",
  "patternTransform", "maskUnits", "maskContentUnits", "clipPathUnits", "spreadMethod", "startOffset", "textLength",
  "lengthAdjust", "markerUnits", "markerWidth", "markerHeight", "refX", "refY", "filterUnits", "primitiveUnits",
  "stdDeviation", "baseFrequency", "numOctaves", "tableValues", "kernelMatrix", "targetX", "targetY",
]);

/** Props that would let the component put its own HTML or code into the page. */
const FORBIDDEN_ATTRIBUTES = new Set(["dangerouslySetInnerHTML", "innerHTML", "v-html", "v-text"]);

const NAME_CHARS = /[A-Za-z0-9_:.-]/;
const NAME_START = /[A-Za-z_]/;
const MAX_CANDIDATES = 5;

interface ParsedNode {
  name: string;
  attrs: Array<[string, string]>;
  children: Array<ParsedNode | string>;
}

class ExtractError extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

function issue(level: SvgIssue["level"], code: string, message: string): SvgIssue {
  return { level, code, message };
}

export function detectSyntax(text: string, fileName?: string): SourceSyntax {
  const lower = fileName?.toLowerCase() ?? "";
  if (lower.endsWith(".vue")) return "vue";
  if (/\.(jsx|tsx|js|ts|mjs|cjs)$/.test(lower)) return "jsx";
  if (lower.endsWith(".svg")) return "svg";
  const head = text.trimStart().slice(0, 200);
  if (/^(<\?xml|<!--|<svg[\s>])/i.test(head)) return "svg";
  if (/<template[\s>]/i.test(text)) return "vue";
  return "jsx";
}

// ---- small helpers --------------------------------------------------------

const NAMED_ENTITIES: Readonly<Record<string, string>> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

/** Decodes the entities a JSX or HTML text may hold. An unknown one stays as typed. */
function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-fA-F]{1,6}|#\d{1,7}|[a-zA-Z]{2,8});/g, (whole, body: string) => {
    if (body.startsWith("#")) {
      const code = body[1] === "x" || body[1] === "X" ? Number.parseInt(body.slice(2), 16) : Number.parseInt(body.slice(1), 10);
      if (code < 32 || code > 0x10ffff || (code >= 0xd800 && code <= 0xdfff)) return "";
      return String.fromCodePoint(code);
    }
    return NAMED_ENTITIES[body] ?? whole;
  });
}

function escapeXml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/** Maps a React prop or Vue attribute name to the SVG attribute name. Event props keep an "on" name so the sanitiser refuses them. */
function toSvgAttribute(name: string): string {
  if (name === "className") return "class";
  if (name === "xlinkHref") return "xlink:href";
  if (/^on[A-Za-z]/.test(name)) return name;
  if (KEEP_CASE.has(name)) return name;
  return name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
}

const SIMPLE_STRING = /^(?:"((?:[^"\\\n]|\\.)*)"|'((?:[^'\\\n]|\\.)*)')$/;
const SIMPLE_TEMPLATE = /^`([^`$\\]*)`$/;
const SIMPLE_NUMBER = /^-?(?:\d+\.?\d*|\.\d+)$/;

function unescapeLiteral(body: string): string {
  return body.replace(/\\(u[0-9a-fA-F]{4}|.)/g, (_match, escape: string) => {
    if (escape.length === 5) return String.fromCharCode(Number.parseInt(escape.slice(1), 16));
    if (escape === "n") return "\n";
    if (escape === "t") return "\t";
    return escape;
  });
}

/** The text of a literal string or number, or null when the expression needs the code to run. */
function literalValue(expression: string): string | null {
  const text = expression.trim();
  const string = SIMPLE_STRING.exec(text);
  if (string) return unescapeLiteral(string[1] ?? string[2] ?? "");
  const template = SIMPLE_TEMPLATE.exec(text);
  if (template) return template[1] ?? "";
  if (SIMPLE_NUMBER.test(text)) return text;
  return null;
}

/** style={{ fill: "red", strokeWidth: 2 }} as "fill:red;stroke-width:2", or null when any value is computed. */
function styleObject(expression: string): string | null {
  const text = expression.trim();
  if (!text.startsWith("{") || !text.endsWith("}")) return null;
  const parts: string[] = [];
  let rest = text.slice(1, -1).trim();
  while (rest.length > 0) {
    const pair = /^(?:([A-Za-z_$][\w$]*)|"([^"]*)"|'([^']*)')\s*:\s*/.exec(rest);
    if (!pair) return null;
    rest = rest.slice(pair[0].length);
    const value = /^(?:"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|-?(?:\d+\.?\d*|\.\d+))/.exec(rest);
    if (!value) return null;
    const key = pair[1] ?? pair[2] ?? pair[3] ?? "";
    const literal = literalValue(value[0]);
    if (literal === null) return null;
    parts.push(`${key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}:${literal}`);
    rest = rest.slice(value[0].length).trim();
    if (rest.startsWith(",")) rest = rest.slice(1).trim();
    else if (rest.length > 0) return null;
  }
  return parts.join(";");
}

// ---- the parser -----------------------------------------------------------

class Parser {
  pos = 0;
  elements = 0;
  readonly notes: SvgIssue[] = [];
  private readonly noted = new Set<string>();

  constructor(
    private readonly src: string,
    private readonly mode: "jsx" | "vue",
  ) {}

  note(code: string, message: string): void {
    if (this.noted.has(message)) return;
    this.noted.add(message);
    this.notes.push(issue("warning", code, message));
  }

  private fail(code: string, message: string): never {
    throw new ExtractError(code, message);
  }

  private skipSpace(): void {
    while (this.pos < this.src.length && /\s/.test(this.src[this.pos] ?? "")) this.pos += 1;
  }

  /** Reads {...} with its contents, honouring strings, template literals and comments. pos is on the "{". */
  private readBraced(): string {
    const start = this.pos;
    let depth = 0;
    let i = this.pos;
    while (i < this.src.length) {
      const char = this.src[i];
      if (char === '"' || char === "'" || char === "`") {
        i += 1;
        while (i < this.src.length && this.src[i] !== char) i += this.src[i] === "\\" ? 2 : 1;
      } else if (char === "/" && this.src[i + 1] === "/") {
        while (i < this.src.length && this.src[i] !== "\n") i += 1;
      } else if (char === "/" && this.src[i + 1] === "*") {
        const end = this.src.indexOf("*/", i + 2);
        if (end === -1) this.fail("unterminated-expression", "A comment inside braces is never closed.");
        i = end + 1;
      } else if (char === "{") depth += 1;
      else if (char === "}") {
        depth -= 1;
        if (depth === 0) {
          this.pos = i + 1;
          return this.src.slice(start + 1, i);
        }
      }
      i += 1;
    }
    return this.fail("unterminated-expression", "A { is never closed.");
  }

  private readName(): string {
    const start = this.pos;
    if (!NAME_START.test(this.src[this.pos] ?? "")) return "";
    while (this.pos < this.src.length && NAME_CHARS.test(this.src[this.pos] ?? "")) this.pos += 1;
    return this.src.slice(start, this.pos);
  }

  private readAttributeName(): string {
    const start = this.pos;
    while (this.pos < this.src.length && /[A-Za-z0-9_:.@#-]/.test(this.src[this.pos] ?? "")) this.pos += 1;
    return this.src.slice(start, this.pos);
  }

  /** The attribute list of an open tag. Leaves pos after ">" and says whether the tag closed itself. */
  private readAttributes(element: ParsedNode): boolean {
    for (let guard = 0; guard < 400; guard += 1) {
      this.skipSpace();
      const char = this.src[this.pos];
      if (char === undefined) this.fail("unterminated-tag", `The <${element.name}> tag is never finished.`);
      if (char === ">") {
        this.pos += 1;
        return false;
      }
      if (char === "/" && this.src[this.pos + 1] === ">") {
        this.pos += 2;
        return true;
      }
      if (char === "{" && this.mode === "jsx") {
        this.readBraced();
        this.note("spread-ignored", "Props spread into the <svg> at runtime ({...props}) have no value without running the component, so they were ignored.");
        continue;
      }
      const raw = this.readAttributeName();
      if (raw === "") this.fail("bad-attribute", `Unexpected "${char}" inside the <${element.name}> tag.`);
      this.skipSpace();
      let value: string | null = null;
      if (this.src[this.pos] === "=") {
        this.pos += 1;
        this.skipSpace();
        value = this.readAttributeValue(raw, element);
      } else value = "true";
      this.addAttribute(element, raw, value);
    }
    return this.fail("too-many-attributes", `The <${element.name}> tag has too many attributes.`);
  }

  /** The value after "=": a quoted string, a {expression} (JSX) or a bare word (Vue). Null means it was computed. */
  private readAttributeValue(rawName: string, element: ParsedNode): string | null {
    const char = this.src[this.pos];
    if (char === '"' || char === "'") {
      const end = this.src.indexOf(char, this.pos + 1);
      if (end === -1) this.fail("unterminated-attribute", `The value of "${rawName}" is never closed.`);
      const value = decodeEntities(this.src.slice(this.pos + 1, end));
      this.pos = end + 1;
      return value;
    }
    if (char === "{" && this.mode === "jsx") {
      const expression = this.readBraced();
      const literal = literalValue(expression);
      if (literal !== null) return literal;
      if (rawName === "style") {
        const style = styleObject(expression);
        if (style !== null) return style;
      }
      this.note("computed-attribute", `"${rawName}" on <${element.name}> is worked out when the component runs, so it was dropped. Write it out literally to keep it.`);
      return null;
    }
    const bare = /^[^\s"'=<>`/]+/.exec(this.src.slice(this.pos, this.pos + 400));
    if (this.mode === "vue" && bare) {
      this.pos += bare[0].length;
      return decodeEntities(bare[0]);
    }
    return this.fail("bad-attribute", `The value of "${rawName}" on <${element.name}> is not a plain string or number.`);
  }

  private addAttribute(element: ParsedNode, rawName: string, value: string | null): void {
    if (FORBIDDEN_ATTRIBUTES.has(rawName)) this.fail("unsafe-source", `"${rawName}" lets a component write its own markup into the page. It is not accepted.`);
    // Vue: @click and v-on:click are event handlers. Name them like an on* attribute so the sanitiser refuses the file.
    const vueEvent = /^(?:@|v-on:)([A-Za-z][\w-]*)/.exec(rawName);
    if (vueEvent) {
      element.attrs.push([`on${vueEvent[1]}`, "x"]);
      return;
    }
    if (/^(?::|v-bind\b|v-[a-z]|#|ref$|key$)/.test(rawName)) {
      if (!/^(?:ref|key)$/.test(rawName)) this.note("computed-attribute", `"${rawName}" is bound or controlled when the component runs, so it was dropped.`);
      return;
    }
    // An event prop is refused even when its value is computed: the sanitiser rejects any "on" name.
    if (/^on[A-Za-z]/.test(rawName)) {
      element.attrs.push([rawName, "x"]);
      return;
    }
    if (value === null) return;
    element.attrs.push([toSvgAttribute(rawName), value]);
  }

  private childFromExpression(expression: string, into: Array<ParsedNode | string>): void {
    const literal = literalValue(expression);
    if (literal !== null) {
      into.push(literal);
      return;
    }
    const withoutComments = expression.replace(/\/\*[\s\S]*?\*\//g, "").trim();
    if (withoutComments === "") return;
    this.note("computed-child", "Content worked out when the component runs (conditions, loops, variables) was dropped. Write the shapes out literally to keep them.");
  }

  /** Parses one element. pos is on its "<". */
  parseElement(depth: number): ParsedNode {
    if (depth > ASSET_LIMITS.maxDepth) this.fail("too-deep", `The picture is nested more than ${ASSET_LIMITS.maxDepth} levels deep.`);
    this.elements += 1;
    if (this.elements > ASSET_LIMITS.maxElements) this.fail("too-many-elements", `The picture has more than ${ASSET_LIMITS.maxElements} elements.`);
    this.pos += 1; // "<"
    const element: ParsedNode = { name: this.readName(), attrs: [], children: [] };
    const fragment = element.name === "" && this.src[this.pos] === ">";
    if (element.name === "" && !fragment) this.fail("bad-tag", "A < is followed by something that is not a tag name.");
    const selfClosed = fragment ? this.consumeFragmentOpen() : this.readAttributes(element);
    if (!selfClosed) this.readChildren(element, depth);
    return element;
  }

  private consumeFragmentOpen(): boolean {
    this.pos += 1;
    return false;
  }

  private readChildren(element: ParsedNode, depth: number): void {
    for (let guard = 0; guard < ASSET_LIMITS.maxElements * 4; guard += 1) {
      if (this.pos >= this.src.length) this.fail("unterminated-tag", `<${element.name || ""}> is never closed.`);
      const rest = this.src.slice(this.pos, this.pos + 4);
      if (rest.startsWith("</")) {
        this.pos += 2;
        const name = this.readName();
        this.skipSpace();
        if (this.src[this.pos] !== ">") this.fail("bad-tag", "A closing tag is not finished.");
        this.pos += 1;
        if (name !== element.name) this.fail("mismatched-tag", `</${name}> closes <${element.name}>.`);
        return;
      }
      if (rest === "<!--") {
        const end = this.src.indexOf("-->", this.pos + 4);
        if (end === -1) this.fail("unterminated-comment", "A comment is never closed.");
        this.pos = end + 3;
        continue;
      }
      if (rest.startsWith("<")) {
        const child = this.parseElement(depth + 1);
        // A fragment is only a wrapper: its children belong to the parent.
        if (child.name === "") element.children.push(...child.children);
        else element.children.push(child);
        continue;
      }
      if (this.mode === "jsx" && rest.startsWith("{")) {
        this.childFromExpression(this.readBraced(), element.children);
        continue;
      }
      if (this.mode === "vue" && rest.startsWith("{{")) {
        const end = this.src.indexOf("}}", this.pos + 2);
        if (end === -1) this.fail("unterminated-expression", "A {{ is never closed.");
        this.childFromExpression(this.src.slice(this.pos + 2, end), element.children);
        this.pos = end + 2;
        continue;
      }
      let end = this.pos;
      while (end < this.src.length && this.src[end] !== "<" && !(this.mode === "jsx" ? this.src[end] === "{" : this.src.startsWith("{{", end))) end += 1;
      const text = decodeEntities(this.src.slice(this.pos, end)).replace(/\s+/g, " ");
      if (text.trim() !== "") element.children.push(text);
      this.pos = end;
    }
    this.fail("too-complex", "The picture is too complicated to read.");
  }
}

function toXml(node: ParsedNode | string): string {
  if (typeof node === "string") return escapeXml(node);
  const attrs = node.attrs
    .filter(([name]) => /^[A-Za-z_][\w:.-]*$/.test(name))
    .map(([name, value]) => ` ${name}="${escapeXml(value)}"`)
    .join("");
  if (node.children.length === 0) return `<${node.name}${attrs}/>`;
  return `<${node.name}${attrs}>${node.children.map(toXml).join("")}</${node.name}>`;
}

/** Removes the parts of a Vue file that are never the picture, so a string inside them is not mistaken for it. */
function templateOf(text: string): string {
  return text.replace(/<script\b[\s\S]*?<\/script\s*>/gi, " ").replace(/<style\b[\s\S]*?<\/style\s*>/gi, " ");
}

/**
 * Reads the first <svg> element in the text. For .svg input the text is
 * returned unchanged for the sanitiser. Never throws.
 */
export function extractSvgSource(text: string, fileName?: string): ExtractResult {
  if (text.length > ASSET_LIMITS.sourceBytes) {
    return { ok: false, issues: [issue("error", "too-large", `The file is larger than ${Math.round(ASSET_LIMITS.sourceBytes / 1024)} KB.`)] };
  }
  const syntax = detectSyntax(text, fileName);
  if (syntax === "svg") return { ok: true, svg: text, syntax, notes: [] };

  const source = syntax === "vue" ? templateOf(text) : text;
  const candidates = [...source.matchAll(/<svg(?=[\s/>])/g)].slice(0, MAX_CANDIDATES);
  if (candidates.length === 0) {
    return { ok: false, issues: [issue("error", "no-svg", "No <svg> element was found in this file. Add the picture as an .svg file, or paste the component that draws it.")] };
  }

  let firstFailure: SvgIssue | null = null;
  for (const candidate of candidates) {
    const parser = new Parser(source, syntax);
    parser.pos = candidate.index;
    try {
      const root = parser.parseElement(0);
      const notes = [...parser.notes];
      notes.unshift(issue("warning", "source-read-as-text", "The component was read as text and never run. Code outside the <svg> was ignored."));
      return { ok: true, svg: toXml(root), syntax, notes };
    } catch (error) {
      if (error instanceof ExtractError) {
        firstFailure ??= issue("error", error.code, error.message);
        // A file that tries to inject markup is refused outright, not retried at the next <svg>.
        if (error.code === "unsafe-source") break;
      } else throw error;
    }
  }
  return { ok: false, issues: [firstFailure ?? issue("error", "unreadable", "The <svg> could not be read.")] };
}
