/**
 * Functions that run inside the page (page.evaluate / page.addInitScript). Each one is serialised on its own, so it
 * can use nothing from this file except what it defines itself.
 */

export interface LayoutShiftRecord {
  time: number;
  value: number;
  sources: string[];
}

declare global {
  interface Window {
    __cls?: number;
    __shifts?: LayoutShiftRecord[];
  }
  interface LayoutShiftSourceLike {
    node: Node | null;
  }
  interface LayoutShiftEntryLike extends PerformanceEntry {
    value: number;
    hadRecentInput: boolean;
    sources: LayoutShiftSourceLike[];
  }
}

/** Adds up every layout shift the browser reports (the sum Chrome calls CLS without session windows) and keeps what moved. */
export function installLayoutShiftObserver(): void {
  window.__cls = 0;
  window.__shifts = [];
  const name = (node: Node | null): string => {
    if (!(node instanceof Element)) return node ? node.nodeName : "?";
    const cls = typeof node.className === "string" && node.className ? `.${node.className.split(" ")[0]}` : "";
    return `${node.tagName.toLowerCase()}${node.id ? `#${node.id}` : ""}${cls}`;
  };
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries() as LayoutShiftEntryLike[]) {
      if (entry.hadRecentInput) continue;
      window.__cls = (window.__cls ?? 0) + entry.value;
      window.__shifts?.push({ time: entry.startTime, value: entry.value, sources: entry.sources.slice(0, 2).map((source) => name(source.node)) });
    }
  }).observe({ type: "layout-shift", buffered: true });
}

/**
 * Scrolls to the end one step at a time, waiting for two painted frames at every stop, so the page's observers see every
 * node (this is what a visitor who scrolls steadily does). Returns the page height.
 */
export async function scrollThrough(): Promise<number> {
  const frames = () => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
  const pause = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
  const step = Math.max(300, Math.floor(window.innerHeight * 0.6));
  const total = () => document.documentElement.scrollHeight;
  for (let y = 0; y < total(); y += step) {
    window.scrollTo({ top: y, behavior: "instant" });
    await frames();
    await pause(60);
  }
  for (let i = 0; i < 20; i++) {
    window.scrollTo({ top: total(), behavior: "instant" });
    await frames();
    await pause(80);
    if (Math.abs(window.scrollY + window.innerHeight - total()) <= 2) break;
  }
  await pause(900);
  return total();
}

/** The routine that exposed the reveal bug: timers instead of frames, so a slow frame lets the scroll catch up by more than a screen. */
export async function scrollWithTimers(): Promise<number> {
  const pause = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
  const step = Math.max(300, Math.floor(window.innerHeight * 0.6));
  const total = () => document.documentElement.scrollHeight;
  for (let y = 0; y < total(); y += step) {
    window.scrollTo(0, y);
    await pause(140);
  }
  for (let i = 0; i < 40; i++) {
    window.scrollTo(0, total());
    await pause(100);
    if (Math.abs(window.scrollY + window.innerHeight - total()) <= 2) break;
  }
  await pause(900);
  return total();
}

/** What a visitor does with the End key or a link to the last section: one instant jump to the bottom. */
export async function jumpToBottom(): Promise<void> {
  const frames = () => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
  window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" });
  await frames();
  await new Promise<void>((resolve) => setTimeout(resolve, 1000));
}

/** Then a stepwise pass back to the top. */
export async function scrollBackUp(): Promise<void> {
  const frames = () => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
  const step = Math.max(300, Math.floor(window.innerHeight * 0.6));
  for (let y = document.documentElement.scrollHeight; y > 0; y -= step) {
    window.scrollTo({ top: y, behavior: "instant" });
    await frames();
    await new Promise<void>((resolve) => setTimeout(resolve, 60));
  }
  window.scrollTo({ top: 0, behavior: "instant" });
  await frames();
  await new Promise<void>((resolve) => setTimeout(resolve, 900));
}

export interface PendingNodes {
  inView: string[];
  aboveScreen: string[];
}

/** Reveal nodes that are still hidden: those on screen, and those that lie fully above the screen (passed by a fast scroll). */
export function pendingRevealNodes(): PendingNodes {
  const name = (node: Element): string => `${node.tagName.toLowerCase()}${node.id ? `#${node.id}` : ""}${typeof node.className === "string" && node.className ? `.${node.className.split(" ")[0]}` : ""}`;
  const inView: string[] = [];
  const aboveScreen: string[] = [];
  for (const node of document.querySelectorAll('[data-reveal="pending"]')) {
    const rect = node.getBoundingClientRect();
    if (rect.bottom <= 0) aboveScreen.push(name(node));
    else if (rect.top < window.innerHeight) inView.push(name(node));
  }
  return { inView, aboveScreen };
}

/** A text that is set in a weight or style no declared face provides, so the browser fakes it (a slanted upright face) or takes another face. */
export interface UncoveredFace {
  family: string;
  style: string;
  weight: number;
  /** Tag and first class of the element that holds the text, as the findings name it. */
  element: string;
  /** The first characters of the text. */
  text: string;
}

export interface FontAudit {
  /** Font faces whose file could not be loaded. */
  failed: string[];
  /** Used weights and styles that no declared face provides. One entry for each family, style, weight, element and text. */
  uncovered: UncoveredFace[];
  /** Used weights and styles whose face is declared but was not loaded after the page settled. */
  notLoaded: string[];
  families: string[];
}

/** Compares what the page's text really uses with the faces the page declares and loaded. */
export async function auditFonts(): Promise<FontAudit> {
  await document.fonts.ready;
  const clean = (family: string) => family.replace(/^["']|["']$/g, "");
  const faces = [...document.fonts].map((face) => {
    const range = face.weight.split(/\s+/).map(Number);
    return { family: clean(face.family), style: face.style, min: range[0], max: range[range.length - 1], status: face.status };
  });
  const failed = faces.filter((face) => face.status === "error").map((face) => `${face.family} ${face.style} ${face.min}-${face.max}`);
  const families = [...new Set(faces.map((face) => face.family))];
  const describe = (element: Element): string => `${element.tagName.toLowerCase()}${element.id ? `#${element.id}` : ""}${typeof element.className === "string" && element.className ? `.${element.className.split(" ")[0]}` : ""}`;

  const uncovered = new Map<string, UncoveredFace>();
  const notLoaded = new Map<string, string>();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node.textContent?.trim();
    const element = node.parentElement;
    // The warm-up text is out of sight by design (it only builds the faces); it is never read, so it is not audited.
    if (!text || !element || element.closest(".sr-only, [data-font-warmup]")) continue;
    const style = getComputedStyle(element);
    if (style.visibility === "hidden" || style.display === "none") continue;
    const family = clean(style.fontFamily.split(",")[0].trim());
    if (!families.includes(family)) continue;
    const weight = Number(style.fontWeight);
    const key = `${family} ${style.fontStyle} ${weight}`;
    const declared = faces.filter((face) => face.family === family);
    const exact = declared.filter((face) => face.style === style.fontStyle && face.min <= weight && weight <= face.max);
    if (exact.length === 0) {
      const used: UncoveredFace = { family, style: style.fontStyle, weight, element: describe(element), text: text.slice(0, 24) };
      uncovered.set(`${key} ${used.element} ${used.text}`, used);
    } else if (!document.fonts.check(`${style.fontStyle} ${weight} 16px "${family}"`, text.slice(0, 40)) && !notLoaded.has(key)) {
      notLoaded.set(key, `${key} in ${describe(element)}`);
    }
  }
  return { failed, uncovered: [...uncovered.values()], notLoaded: [...notLoaded.values()], families };
}

export interface OverflowReport {
  scrollWidth: number;
  clientWidth: number;
  offenders: string[];
}

/** Content wider than the screen (a horizontal scroll bar), with the widest offenders named. */
export function findHorizontalOverflow(): OverflowReport {
  const clientWidth = document.documentElement.clientWidth;
  const scrollWidth = document.documentElement.scrollWidth;
  const offenders: string[] = [];
  if (scrollWidth > clientWidth + 1) {
    for (const element of document.body.querySelectorAll("*")) {
      const rect = element.getBoundingClientRect();
      if (rect.width > 0 && rect.right > clientWidth + 1 && offenders.length < 4) {
        offenders.push(`${element.tagName.toLowerCase()}${element.id ? `#${element.id}` : ""}${typeof element.className === "string" && element.className ? `.${element.className.split(" ")[0]}` : ""} right=${Math.round(rect.right)}`);
      }
    }
  }
  return { scrollWidth, clientWidth, offenders };
}

/** Images that finished loading without a picture. */
export function brokenImages(): string[] {
  return [...document.images].filter((image) => image.complete && image.naturalWidth === 0 && image.currentSrc !== "").map((image) => image.currentSrc.slice(0, 120));
}

/** Resolves after the next animation frame has been produced. */
export function nextFrame(): Promise<void> {
  return new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
}

/** One element as the page lays it out, for comparing the page in the fallback faces with the page in the web fonts. */
export interface LayoutBox {
  /** Tag and first two classes, enough to find the element. */
  selector: string;
  /** The first characters of the text inside it, which tell two elements with the same selector apart. */
  text: string;
  /** Distance from the top of the page, and height. */
  top: number;
  height: number;
  /** Index of the parent element in the same list, or -1. */
  parent: number;
  /**
   * An element the comparison leaves out, with everything inside it: not displayed, positioned out of the flow (decoration and overlays
   * take their size from a parent and move nothing), SVG, or the typing line of the call-to-action band, which changes by design.
   * Inline elements are left out as well but not what is inside them: their height is the height of the font's glyph box, which
   * moves nothing, and a line that wraps differently shows up in the height of the block that holds them.
   */
  skip: boolean;
  /**
   * The text is set in an alias family that loads with font-display: optional (src/lib/fonts/optional-faces.json). Such a face is
   * never swapped in after the page is drawn, so the difference between the fallback face and the web font cannot move this element
   * while the page is on screen; a comparison of the two faces says nothing about it.
   */
  noSwap: boolean;
}

/**
 * Every element under the body, in document order, so that two pages built from the same markup can be compared index by index.
 * Hidden elements and SVG are kept in the list (and marked) so that the indexes still line up.
 */
export function measureLayoutBoxes(): LayoutBox[] {
  // Scripts and templates are not laid out, and the number of script elements the framework streams in differs from one load to the next.
  const elements = [...document.body.querySelectorAll("*:not(script, style, noscript, template)")];
  const index = new Map<Element, number>(elements.map((element, position) => [element, position]));
  const subtreeSkipped: boolean[] = [];
  return elements.map((element, position) => {
    const style = getComputedStyle(element);
    const box = element.getBoundingClientRect();
    const classes = typeof element.className === "string" && element.className ? `.${element.className.split(" ").slice(0, 2).join(".")}` : "";
    const parent = element.parentElement ? (index.get(element.parentElement) ?? -1) : -1;
    const hidesSubtree =
      style.display === "none" ||
      style.visibility === "hidden" ||
      style.position === "absolute" ||
      style.position === "fixed" ||
      element.closest("svg, .sr-only, #cta-heading + div") !== null;
    subtreeSkipped[position] = hidesSubtree || (parent >= 0 && subtreeSkipped[parent]);
    return {
      selector: `${element.tagName.toLowerCase()}${classes}`,
      text: (element.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 36),
      top: Math.round((box.top + window.scrollY) * 10) / 10,
      height: Math.round(box.height * 10) / 10,
      parent,
      skip: subtreeSkipped[position] || style.display === "inline" || style.display === "contents",
      noSwap: /^["']?[^,"']+ Optional["']?$/.test(style.fontFamily.split(",")[0].trim()),
    };
  });
}
