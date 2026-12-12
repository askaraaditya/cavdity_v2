import { ASSET_LIMITS } from "@/lib/assets/limits";
import { parseXml, walkElements } from "@/lib/assets/svg-parse";
import { serializeSvg } from "@/lib/assets/svg-serialize";
import type { SanitizeResult, SvgElementNode, SvgInfo, SvgIssue, SvgNode, SvgViewBox } from "@/lib/assets/svg-tree";

/**
 * Turns untrusted SVG text into a clean tree, or says why it cannot.
 *
 * The method is "parse, allow, rebuild", not "find and remove bad parts":
 *   1. parse the text with a strict reader (svg-parse.ts);
 *   2. reject the whole file if anything dangerous appears anywhere in it
 *      (scripts, event handlers, outside references, script-like values);
 *   3. build a new tree out of allowlisted elements and attributes only,
 *      validating each value against its own grammar;
 *   4. write that tree back to text (svg-serialize.ts).
 * What is stored and shown is the rebuilt tree. Nothing from the upload is
 * ever passed through as-is, and nothing here evaluates or fetches anything.
 */

export interface SanitizeOptions {
  /** Redraw fixed colours in currentColor so the artwork follows the template's text colour. */
  themeColors?: boolean;
}

const ALLOWED_ELEMENTS: ReadonlySet<string> = new Set([
  "svg", "g", "defs", "path", "circle", "ellipse", "rect", "line", "polyline", "polygon", "text", "tspan", "title", "desc",
  "linearGradient", "radialGradient", "stop", "clipPath", "mask", "pattern", "symbol", "use",
]);

const TEXT_ELEMENTS: ReadonlySet<string> = new Set(["text", "tspan", "title", "desc"]);
const SHAPE_ELEMENTS: ReadonlySet<string> = new Set(["path", "circle", "ellipse", "rect", "line", "polyline", "polygon", "text", "use"]);

/** Elements that make the whole file unacceptable, keyed by lower-case local name. */
const BLOCKED_ELEMENTS: Readonly<Record<string, string>> = {
  script: "<script> can run code.",
  foreignobject: "<foreignObject> embeds HTML, which can run code.",
  iframe: "<iframe> embeds another page.",
  object: "<object> embeds outside content.",
  embed: "<embed> embeds outside content.",
  link: "<link> loads outside files.",
  style: "<style> blocks apply to the whole page and clash with its own styles. Use fill and stroke attributes instead.",
  image: "<image> loads pictures from outside the file.",
  a: "Links inside an SVG are not allowed.",
  animate: "Animation elements can turn attributes into unsafe values.",
  animatemotion: "Animation elements can turn attributes into unsafe values.",
  animatetransform: "Animation elements can turn attributes into unsafe values.",
  set: "<set> can turn attributes into unsafe values.",
  discard: "Animation elements can turn attributes into unsafe values.",
  audio: "Media elements are not allowed.",
  video: "Media elements are not allowed.",
  canvas: "<canvas> is not allowed.",
  handler: "Event handler elements are not allowed.",
  listener: "Event listener elements are not allowed.",
  feimage: "<feImage> loads pictures from outside the file.",
};

/** Attributes dropped without a word: they carry no drawing information. */
function isSilentlyIgnored(lower: string): boolean {
  return (
    lower === "xmlns" ||
    lower.startsWith("xmlns:") ||
    lower.startsWith("xml:") ||
    lower === "version" ||
    lower === "baseprofile" ||
    lower === "enable-background" ||
    lower === "xlink:type" ||
    lower === "xlink:actuate" ||
    lower === "xlink:show"
  );
}

const NUM = "[+-]?(?:\\d+\\.?\\d*|\\.\\d+)(?:[eE][+-]?\\d+)?";
const NUMBER_PATTERN = new RegExp(`^${NUM}$`);
const LENGTH_PATTERN = new RegExp(`^${NUM}(?:px|em|rem|ex|pt|pc|mm|cm|in|%)?$`);
const TRANSFORM_PATTERN = new RegExp(`^(?:matrix|translate|scale|rotate|skewX|skewY)\\(\\s*${NUM}(?:\\s*[,\\s]\\s*${NUM})*\\s*\\)$`);
const ID_PATTERN = /^[A-Za-z][\w-]{0,63}$/;
const FRAGMENT_PATTERN = /^#([A-Za-z][\w-]{0,63})$/;
const HEX_COLOR = /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const FUNCTION_COLOR = /^(?:rgb|rgba|hsl|hsla)\(\s*[\d.%\s,/+-]{1,60}\)$/i;
const NAMED_COLOR = /^[a-z]{3,24}$/i;
const THEME_TOKEN = /^var\(\s*--color-[a-z0-9-]{1,40}\s*\)$/;
const URL_REFERENCE = /^url\(\s*#([A-Za-z][\w-]{0,63})\s*\)(?:\s+(?:none|currentColor|#[0-9a-f]{3,8}))?$/i;
const MAX_MAGNITUDE = 1_000_000;

type Rule = (value: string) => string | null;

const length: Rule = (value) => {
  if (!LENGTH_PATTERN.test(value)) return null;
  return Math.abs(Number.parseFloat(value)) <= MAX_MAGNITUDE ? value : null;
};

const lengthList: Rule = (value) => {
  const parts = value.split(/[\s,]+/).filter(Boolean);
  if (parts.length === 0 || parts.length > 64) return null;
  return parts.every((part) => length(part) !== null) ? parts.join(" ") : null;
};

const numberValue: Rule = (value) => {
  if (!NUMBER_PATTERN.test(value)) return null;
  return Math.abs(Number.parseFloat(value)) <= MAX_MAGNITUDE ? value : null;
};

const opacity: Rule = (value) => (NUMBER_PATTERN.test(value) || new RegExp(`^${NUM}%$`).test(value) ? value : null);

function oneOf(...allowed: string[]): Rule {
  return (value) => (allowed.includes(value) ? value : null);
}

const paint: Rule = (value) => {
  if (/^(?:none|transparent|inherit)$/i.test(value)) return value.toLowerCase();
  if (/^currentcolor$/i.test(value)) return "currentColor";
  if (HEX_COLOR.test(value) || FUNCTION_COLOR.test(value) || NAMED_COLOR.test(value)) return value;
  if (THEME_TOKEN.test(value) || URL_REFERENCE.test(value)) return value;
  return null;
};

const urlOrNone: Rule = (value) => (value === "none" || URL_REFERENCE.test(value) ? value : null);

const pathData: Rule = (value) => {
  if (value.length > ASSET_LIMITS.maxPathLength) return null;
  if (!/^[MmLlHhVvCcSsQqTtAaZz\d\s,.eE+-]+$/.test(value)) return null;
  return /^\s*[Mm]/.test(value) ? value.trim() : null;
};

const pointList: Rule = (value) => (value.length <= ASSET_LIMITS.maxPointsLength && /^[\d\s,.eE+-]+$/.test(value) ? value.trim() : null);

const transform: Rule = (value) => {
  const parts = value.trim().split(/(?<=\))\s*,?\s*/).filter(Boolean);
  return parts.length > 0 && parts.length <= 20 && parts.every((part) => TRANSFORM_PATTERN.test(part)) ? parts.join(" ") : null;
};

const dashArray: Rule = (value) => (value === "none" ? value : lengthList(value));
const units = oneOf("userSpaceOnUse", "objectBoundingBox");
const fontFamily: Rule = (value) => (/^[\w\s,'"-]{1,80}$/.test(value) ? value : null);
const fontWeight: Rule = (value) => (/^(?:normal|bold|bolder|lighter|[1-9]00)$/.test(value) ? value : null);
const aspectRatio: Rule = (value) => (/^(?:none|x(?:Min|Mid|Max)Y(?:Min|Mid|Max))(?:\s+(?:meet|slice))?$/.test(value) ? value : null);

const ATTRIBUTE_RULES: Readonly<Record<string, Rule>> = {
  x: lengthList, y: lengthList, width: length, height: length, cx: length, cy: length, r: length, rx: length, ry: length,
  x1: length, y1: length, x2: length, y2: length, fx: length, fy: length, fr: length, dx: lengthList, dy: lengthList,
  d: pathData, points: pointList, transform, gradientTransform: transform, patternTransform: transform,
  preserveAspectRatio: aspectRatio, viewBox: (value) => (parseViewBox(value) ? value : null),
  fill: paint, stroke: paint, "stop-color": paint, color: paint,
  opacity, "fill-opacity": opacity, "stroke-opacity": opacity, "stop-opacity": opacity, offset: opacity,
  "stroke-width": length, "stroke-miterlimit": numberValue, "stroke-dasharray": dashArray, "stroke-dashoffset": length,
  "stroke-linecap": oneOf("butt", "round", "square"), "stroke-linejoin": oneOf("miter", "round", "bevel", "miter-clip", "arcs"),
  "fill-rule": oneOf("nonzero", "evenodd"), "clip-rule": oneOf("nonzero", "evenodd"),
  "clip-path": urlOrNone, mask: urlOrNone, "vector-effect": oneOf("none", "non-scaling-stroke"),
  gradientUnits: units, patternUnits: units, patternContentUnits: units, maskUnits: units, maskContentUnits: units, clipPathUnits: units,
  spreadMethod: oneOf("pad", "reflect", "repeat"),
  "text-anchor": oneOf("start", "middle", "end"), "dominant-baseline": oneOf("auto", "middle", "central", "hanging", "alphabetic", "text-before-edge", "text-after-edge"),
  "font-size": length, "font-weight": fontWeight, "font-family": fontFamily, "letter-spacing": length,
};

/** Properties a `style="…"` attribute may carry; each is moved to the attribute of the same name. */
const STYLE_PROPERTIES: ReadonlySet<string> = new Set([
  "fill", "stroke", "stroke-width", "stroke-linecap", "stroke-linejoin", "stroke-miterlimit", "stroke-dasharray", "stroke-dashoffset",
  "stroke-opacity", "fill-opacity", "fill-rule", "clip-rule", "opacity", "stop-color", "stop-opacity", "color", "clip-path", "mask",
  "font-size", "font-weight", "font-family", "text-anchor", "vector-effect",
]);

const PAINT_ATTRIBUTES = ["fill", "stroke"] as const;

export function parseViewBox(value: string): SvgViewBox | null {
  const parts = value.trim().split(/[\s,]+/);
  if (parts.length !== 4) return null;
  const numbers = parts.map((part) => (NUMBER_PATTERN.test(part) ? Number.parseFloat(part) : Number.NaN));
  const [x, y, width, height] = numbers;
  if (x === undefined || y === undefined || width === undefined || height === undefined) return null;
  if (![x, y, width, height].every(Number.isFinite)) return null;
  if (width <= 0 || height <= 0 || Math.abs(x) > MAX_MAGNITUDE || Math.abs(y) > MAX_MAGNITUDE || width > MAX_MAGNITUDE || height > MAX_MAGNITUDE) return null;
  return { x, y, width, height };
}

function splitName(name: string): { prefix: string | null; local: string } {
  const colon = name.indexOf(":");
  return colon === -1 ? { prefix: null, local: name } : { prefix: name.slice(0, colon), local: name.slice(colon + 1) };
}

function truncate(value: string, max = 40): string {
  return value.length > max ? `${value.slice(0, max)}…` : value;
}

/** Whitespace, control and zero-width characters removed, so "java\nscript:" cannot slip through. */
function squash(value: string): string {
  return value.replace(/[\s\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060\ufeff]+/g, "").toLowerCase();
}

/** Step 2: anything dangerous anywhere in the file, including inside parts that would be dropped later. */
function findDangers(root: SvgElementNode, issues: SvgIssue[]): void {
  const seen = new Set<string>();
  const report = (code: string, message: string, line: number) => {
    const key = `${code}:${message}`;
    if (seen.has(key)) return;
    seen.add(key);
    issues.push({ level: "error", code, message, line });
  };

  walkElements(root, (element) => {
    const { local } = splitName(element.name);
    const blocked = BLOCKED_ELEMENTS[local.toLowerCase()];
    if (blocked) report("blocked-element", `<${local}> is not allowed. ${blocked}`, element.line);

    for (const [name, value] of Object.entries(element.attrs)) {
      const attributeLocal = splitName(name).local.toLowerCase();
      if (attributeLocal.startsWith("on")) {
        report("event-handler", `The attribute "${name}" is an event handler, which runs code. Remove it.`, element.line);
        continue;
      }
      const squashed = squash(value);
      if (/(?:javascript|vbscript|livescript):/.test(squashed) || /^data:/.test(squashed) || /url\(["']?(?:data|javascript|vbscript):/.test(squashed)) {
        report("unsafe-value", `The attribute "${name}" holds a script or data address, which is not allowed.`, element.line);
      }
      if (/url\(\s*(?!["']?#)/i.test(value)) {
        report("external-reference", `The attribute "${name}" refers to something outside the file. Only references to shapes inside the same file (url(#id)) are allowed.`, element.line);
      }
      if (/expression\(|@import|behavior:|-moz-binding/.test(squashed) || value.includes("\\")) {
        report("unsafe-value", `The attribute "${name}" holds a value that is not allowed.`, element.line);
      }
      if (attributeLocal === "href" && !FRAGMENT_PATTERN.test(value.trim()) && splitName(element.name).local === "use") {
        report("external-reference", "A <use> element points outside the file. It may only point at a shape in the same file (href=\"#id\").", element.line);
      }
    }
  });
}

interface Reference {
  element: SvgElementNode;
  attribute: string;
  id: string;
}

interface Context {
  warnings: SvgIssue[];
  strippedElements: Map<string, number>;
  strippedAttributes: Map<string, number>;
  ids: Set<string>;
  references: Reference[];
  styleAttributes: number;
  droppedText: number;
  elementCount: number;
}

function count(map: Map<string, number>, key: string): void {
  map.set(key, (map.get(key) ?? 0) + 1);
}

/**
 * The ids a value points at: url(#id) anywhere, and a bare "#id" only in href.
 * A bare "#fff" or "#abcdef" in any other attribute is a colour, not a link.
 */
function referencesIn(name: string, value: string): string[] {
  const ids: string[] = [];
  for (const match of value.matchAll(/url\(\s*#([A-Za-z][\w-]{0,63})\s*\)/g)) {
    if (match[1]) ids.push(match[1]);
  }
  if (name === "href") {
    const fragment = FRAGMENT_PATTERN.exec(value.trim());
    if (fragment?.[1]) ids.push(fragment[1]);
  }
  return ids;
}

function setAttribute(element: SvgElementNode, name: string, value: string, ctx: Context): void {
  element.attrs[name] = value;
  for (const id of referencesIn(name, value)) ctx.references.push({ element, attribute: name, id });
}

function convertStyle(value: string, source: SvgElementNode, target: SvgElementNode, ctx: Context): void {
  for (const declaration of value.split(";")) {
    const colon = declaration.indexOf(":");
    if (colon === -1) continue;
    const property = declaration.slice(0, colon).trim().toLowerCase();
    const raw = declaration.slice(colon + 1).replace(/!important/i, "").trim();
    if (!property) continue;
    const rule = ATTRIBUTE_RULES[property];
    if (!STYLE_PROPERTIES.has(property) || !rule) {
      count(ctx.strippedAttributes, `style:${property}`);
      continue;
    }
    // A real attribute on the element wins over the same property in its style, as in browsers' cascade for presentation attributes.
    if (Object.hasOwn(source.attrs, property) && source.attrs[property] !== undefined) continue;
    const cleaned = rule(raw);
    if (cleaned === null) {
      ctx.warnings.push({ level: "warning", code: "invalid-value", message: `Dropped style "${property}: ${truncate(raw)}": not a valid value.`, line: source.line });
      continue;
    }
    setAttribute(target, property, cleaned, ctx);
    ctx.styleAttributes += 1;
  }
}

function cleanAttributes(source: SvgElementNode, target: SvgElementNode, ctx: Context): void {
  for (const [name, rawValue] of Object.entries(source.attrs)) {
    const lower = name.toLowerCase();
    const value = rawValue.trim();
    if (isSilentlyIgnored(lower)) continue;

    if (lower === "class" || lower === "role" || lower === "tabindex" || lower === "focusable") {
      count(ctx.strippedAttributes, lower);
      continue;
    }
    if (lower.startsWith("data-") || lower.startsWith("aria-")) {
      count(ctx.strippedAttributes, `${lower.slice(0, lower.indexOf("-") + 1)}*`);
      continue;
    }
    if (lower === "style") {
      if (value.length <= ASSET_LIMITS.maxAttributeLength * 4) convertStyle(value, source, target, ctx);
      continue;
    }
    if (lower === "href" || lower === "xlink:href") {
      const fragment = FRAGMENT_PATTERN.exec(value);
      if (fragment?.[1] && splitName(source.name).local !== "svg") {
        if (!Object.hasOwn(target.attrs, "href")) setAttribute(target, "href", `#${fragment[1]}`, ctx);
      } else {
        count(ctx.strippedAttributes, lower);
      }
      continue;
    }
    if (lower === "id") {
      if (!ID_PATTERN.test(value)) {
        ctx.warnings.push({ level: "warning", code: "invalid-id", message: `Dropped the id "${truncate(value)}": ids must start with a letter and use letters, digits, - or _.`, line: source.line });
      } else if (ctx.ids.has(value)) {
        ctx.warnings.push({ level: "warning", code: "duplicate-id", message: `The id "${value}" is used more than once. Only the first is kept.`, line: source.line });
      } else {
        ctx.ids.add(value);
        target.attrs.id = value;
      }
      continue;
    }

    const rule = Object.hasOwn(ATTRIBUTE_RULES, name) ? ATTRIBUTE_RULES[name] : undefined;
    if (!rule) {
      count(ctx.strippedAttributes, name);
      continue;
    }
    if (value.length > ASSET_LIMITS.maxPathLength) {
      ctx.warnings.push({ level: "warning", code: "invalid-value", message: `Dropped ${name}: the value is too long.`, line: source.line });
      continue;
    }
    const cleaned = rule(value);
    if (cleaned === null) {
      ctx.warnings.push({ level: "warning", code: "invalid-value", message: `Dropped ${name}="${truncate(value)}": not a valid value.`, line: source.line });
      continue;
    }
    setAttribute(target, name, cleaned, ctx);
  }
}

const TEXT_CONTROL = /[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g;

function cleanElement(source: SvgElementNode, ctx: Context): SvgElementNode | null {
  const { prefix, local } = splitName(source.name);
  if (prefix !== null && prefix !== "svg") {
    count(ctx.strippedElements, source.name);
    return null;
  }
  if (!ALLOWED_ELEMENTS.has(local)) {
    count(ctx.strippedElements, local);
    return null;
  }

  const element: SvgElementNode = { type: "element", name: local, attrs: {}, children: [], line: source.line };
  cleanAttributes(source, element, ctx);
  if (local === "use") {
    if (!element.attrs.href) return null;
    ctx.elementCount += 1;
    return element;
  }
  ctx.elementCount += 1;

  for (const child of source.children) {
    if (child.type === "text") {
      const text = child.text.replace(TEXT_CONTROL, "");
      if (TEXT_ELEMENTS.has(local)) {
        if (text.trim() === "" && element.children.length === 0) continue;
        element.children.push({ type: "text", text });
      } else if (text.trim() !== "") {
        ctx.droppedText += 1;
      }
      continue;
    }
    if ((local === "title" || local === "desc") || (local === "text" || local === "tspan") && splitName(child.name).local !== "tspan") {
      count(ctx.strippedElements, splitName(child.name).local);
      continue;
    }
    const cleaned = cleanElement(child, ctx);
    if (cleaned) element.children.push(cleaned);
  }

  if (TEXT_ELEMENTS.has(local)) {
    const total = element.children.reduce((sum, node) => sum + (node.type === "text" ? node.text.length : 0), 0);
    if (total > ASSET_LIMITS.maxTextLength) {
      element.children = element.children.map((node) => (node.type === "text" ? { type: "text" as const, text: node.text.slice(0, ASSET_LIMITS.maxTextLength) } : node));
      ctx.warnings.push({ level: "warning", code: "text-truncated", message: `Text inside <${local}> was shortened to ${ASSET_LIMITS.maxTextLength} characters.`, line: source.line });
    }
  }
  return element;
}

/** Pixel size from a width or height value; null when it is relative (%, em) or missing. */
function pixelSize(value: string | undefined): number | null {
  if (value === undefined) return null;
  const match = new RegExp(`^(${NUM})(?:px)?$`).exec(value);
  const parsed = match?.[1] ? Number.parseFloat(match[1]) : Number.NaN;
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function formatNumber(value: number): string {
  return String(Math.round(value * 1000) / 1000);
}

const HARD_PAINTS = new Set(["none", "transparent", "inherit", "currentcolor"]);

function isHardColor(value: string): boolean {
  return !HARD_PAINTS.has(value.toLowerCase()) && !value.startsWith("url(") && !THEME_TOKEN.test(value);
}

function recolor(root: SvgElementNode): void {
  let painted = false;
  walkElements(root, (element) => {
    if (element.name === "stop") return;
    for (const attribute of PAINT_ATTRIBUTES) {
      const value = element.attrs[attribute];
      if (value === undefined) continue;
      painted = true;
      if (isHardColor(value)) element.attrs[attribute] = "currentColor";
    }
  });
  // An SVG with no paint at all draws in black; make that the theme colour instead.
  if (!painted) root.attrs.fill = "currentColor";
}

function describe(root: SvgElementNode, viewBox: SvgViewBox, width: number, height: number, markup: string, elementCount: number): SvgInfo {
  const colors = new Set<string>();
  let usesCurrentColor = false;
  let usesThemeTokens = false;
  let hasGradients = false;
  walkElements(root, (element) => {
    if (element.name === "linearGradient" || element.name === "radialGradient") hasGradients = true;
    for (const attribute of ["fill", "stroke", "stop-color", "color"]) {
      const value = element.attrs[attribute];
      if (value === undefined) continue;
      if (/^currentcolor$/i.test(value)) usesCurrentColor = true;
      else if (THEME_TOKEN.test(value)) usesThemeTokens = true;
      else if (isHardColor(value)) colors.add(value.toLowerCase());
    }
  });
  return {
    viewBox,
    width,
    height,
    aspectRatio: Math.round((viewBox.width / viewBox.height) * 1000) / 1000,
    elementCount,
    byteLength: new TextEncoder().encode(markup).length,
    colors: [...colors].sort(),
    usesCurrentColor,
    usesThemeTokens,
    hasGradients,
    themeable: colors.size === 0 && (usesCurrentColor || usesThemeTokens),
  };
}

function summarise(map: Map<string, number>, wrap: (key: string) => string): string {
  return [...map.entries()].map(([key, total]) => `${wrap(key)} ×${total}`).join(", ");
}

function hasDrawing(node: SvgNode): boolean {
  return node.type === "element" && (SHAPE_ELEMENTS.has(node.name) || node.children.some(hasDrawing));
}

export function sanitizeSvg(source: string, options: SanitizeOptions = {}): SanitizeResult {
  if (new TextEncoder().encode(source).length > ASSET_LIMITS.sourceBytes) {
    return { ok: false, issues: [{ level: "error", code: "too-large", message: `The file is larger than ${ASSET_LIMITS.sourceBytes / 1024} KB.` }] };
  }

  const parsed = parseXml(source);
  if (!parsed.root) return { ok: false, issues: parsed.issues };

  const issues: SvgIssue[] = [];
  findDangers(parsed.root, issues);
  if (issues.length > 0) return { ok: false, issues };

  const rootName = splitName(parsed.root.name);
  if (rootName.local !== "svg" || (rootName.prefix !== null && rootName.prefix !== "svg")) {
    return { ok: false, issues: [{ level: "error", code: "root-not-svg", message: `The top-level element is <${parsed.root.name}>, not <svg>.`, line: parsed.root.line }] };
  }

  const ctx: Context = {
    warnings: [],
    strippedElements: new Map(),
    strippedAttributes: new Map(),
    ids: new Set(),
    references: [],
    styleAttributes: 0,
    droppedText: 0,
    elementCount: 0,
  };
  const root = cleanElement(parsed.root, ctx);
  if (!root) return { ok: false, issues: [{ level: "error", code: "root-not-svg", message: "The <svg> element could not be read." }] };

  // A reference to an id that is not in the file cannot draw anything; drop it instead of leaving a dangling link.
  for (const reference of ctx.references) {
    if (ctx.ids.has(reference.id)) continue;
    delete reference.element.attrs[reference.attribute];
    ctx.warnings.push({ level: "warning", code: "missing-reference", message: `${reference.attribute} pointed at "#${reference.id}", which is not in the file. It was removed.`, line: reference.element.line });
  }
  root.children = root.children.filter((child) => child.type !== "element" || child.name !== "use" || child.attrs.href !== undefined);

  if (!root.children.some(hasDrawing)) {
    return { ok: false, issues: [...ctx.warnings, { level: "error", code: "empty-drawing", message: "Nothing is left to draw after cleaning. The file needs at least one shape (path, circle, rect…)." }] };
  }

  let viewBox = root.attrs.viewBox ? parseViewBox(root.attrs.viewBox) : null;
  const declaredWidth = pixelSize(root.attrs.width);
  const declaredHeight = pixelSize(root.attrs.height);
  if (!viewBox && declaredWidth && declaredHeight) {
    viewBox = { x: 0, y: 0, width: declaredWidth, height: declaredHeight };
    ctx.warnings.push({ level: "warning", code: "viewbox-derived", message: "The file has no viewBox, so one was made from its width and height." });
  }
  if (!viewBox) {
    return { ok: false, issues: [...ctx.warnings, { level: "error", code: "no-viewbox", message: "The <svg> has no viewBox and no usable width and height, so it cannot scale. Add a viewBox such as viewBox=\"0 0 24 24\"." }] };
  }
  const width = declaredWidth ?? Math.round(viewBox.width * 100) / 100;
  const height = declaredHeight ?? Math.round(viewBox.height * 100) / 100;

  const { viewBox: _viewBox, width: _width, height: _height, ...rest } = root.attrs;
  void _viewBox;
  void _width;
  void _height;
  root.attrs = {
    viewBox: `${formatNumber(viewBox.x)} ${formatNumber(viewBox.y)} ${formatNumber(viewBox.width)} ${formatNumber(viewBox.height)}`,
    width: formatNumber(width),
    height: formatNumber(height),
    ...rest,
  };

  if (options.themeColors) recolor(root);

  if (ctx.strippedElements.size > 0) {
    ctx.warnings.push({ level: "warning", code: "stripped-elements", message: `Removed elements the site does not use: ${summarise(ctx.strippedElements, (key) => `<${key}>`)}.` });
  }
  if (ctx.strippedAttributes.size > 0) {
    ctx.warnings.push({ level: "warning", code: "stripped-attributes", message: `Ignored attributes the site does not use: ${summarise(ctx.strippedAttributes, (key) => key)}.` });
  }
  if (ctx.styleAttributes > 0) {
    ctx.warnings.push({ level: "warning", code: "style-converted", message: `${ctx.styleAttributes} style declaration${ctx.styleAttributes === 1 ? " was" : "s were"} turned into plain attributes.` });
  }
  if (ctx.droppedText > 0) {
    ctx.warnings.push({ level: "warning", code: "text-dropped", message: "Loose text outside <text> elements was removed." });
  }

  const markup = serializeSvg(root);
  const info = describe(root, viewBox, width, height, markup, ctx.elementCount);
  if (info.byteLength > ASSET_LIMITS.sourceBytes) {
    return { ok: false, issues: [{ level: "error", code: "too-large", message: `The cleaned file is larger than ${ASSET_LIMITS.sourceBytes / 1024} KB.` }] };
  }
  return { ok: true, tree: root, markup, info, issues: ctx.warnings };
}
