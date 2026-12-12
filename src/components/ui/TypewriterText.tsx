"use client";

import * as React from "react";
import { animate, useMotionValue, type MotionValue } from "framer-motion";
import { useMotionSettings } from "@/components/MotionProvider";

/** Seconds to type or erase one character, and how long a finished word is held. */
const SECONDS_PER_CHARACTER = 0.07;
const HOLD_SECONDS = 1.6;

/** The name of the highlight that hides the part of the word that is not typed yet, and the rule that makes its letters transparent. */
const REST_HIGHLIGHT = "typed-rest";
const REST_RULE = `::highlight(${REST_HIGHLIGHT}) { color: transparent; }`;

/**
 * The typing cursor: a bar drawn out of the text flow, moved to the end of the typed letters with a transform (see
 * .typed-caret in globals.css), so it takes no room and a layout never sees it move. The 5 px it would have taken are kept
 * in front of the full stop instead (.typed-caret-gap), where they never change line.
 */
const CARET_DRAWN = "typed-caret animate-pulse";
const CARET_GAP = "typed-caret-gap";

interface TypewriterTextProps {
  /** The start of the sentence, drawn before the typed word. */
  lead: string;
  /** Words to cycle through. The first one is what the server renders and what screen readers get. */
  words: readonly string[];
  /** The type of the whole line. */
  lineClassName?: string;
  /** The look of the word and of its cursor. */
  className?: string;
  /** Text that follows the word (a full stop). It is drawn straight after the word and does not get the word's look. */
  suffix?: string;
}

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeToReducedMotion(onChange: () => void): () => void {
  const query = window.matchMedia(REDUCED_MOTION_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

const getReducedMotionSnapshot = () => window.matchMedia(REDUCED_MOTION_QUERY).matches;
/**
 * What the server (and the first client render, while hydrating) assumes. It has to
 * match the server's HTML exactly: framer-motion's useReducedMotion answers with the
 * visitor's real setting on the very first client render, so a visitor who prefers
 * reduced motion got a different tree than the server sent (no cursor) and React
 * threw hydration error #418. This store renders the server's version first, then
 * switches to the real setting straight after hydration.
 */
const getReducedMotionServerSnapshot = () => false;

/** Browsers that cannot hide a range of text without splitting it show the first word and nothing moves. */
const subscribeToNothing = () => () => undefined;
const getHighlightSupport = () => typeof CSS !== "undefined" && "highlights" in CSS && typeof Highlight !== "undefined";
/** The server assumes support, like the reduced-motion store above, so the first client render matches its HTML. */
const getHighlightSupportOnServer = () => true;

/** A timer that framer-motion can stop on unmount, so the loop below needs no setTimeout. */
function wait(seconds: number) {
  return animate(0, 1, { duration: seconds });
}

/**
 * The rule that colours the highlight is added as a constructed stylesheet and not written in globals.css: the CSS compiler of the
 * build does not know the ::highlight() pseudo-element yet and reports every use of it as a warning. A constructed stylesheet is
 * parsed by the browser itself, needs no inline style, and is only ever added in a browser that supports the highlight.
 */
let restSheet: CSSStyleSheet | undefined;
function adoptRestRule() {
  if (!("adoptedStyleSheets" in document)) return;
  restSheet ??= new CSSStyleSheet();
  if (document.adoptedStyleSheets.includes(restSheet)) return;
  restSheet.replaceSync(REST_RULE);
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, restSheet];
}

/** The one highlight every typing line adds its untyped range to. */
function restHighlight(): Highlight {
  adoptRestRule();
  const existing = CSS.highlights.get(REST_HIGHLIGHT);
  if (existing) return existing;
  const created = new Highlight();
  CSS.highlights.set(REST_HIGHLIGHT, created);
  return created;
}

/** The classes of the full stop: the room of the cursor in front of it, and hidden while the word is still being typed. */
function suffixClass(hasCaret: boolean, hidden: boolean): string | undefined {
  const classes = [hasCaret ? CARET_GAP : "", hidden ? "invisible" : ""].filter(Boolean).join(" ");
  return classes || undefined;
}

interface TypewriterLayerProps {
  lead: string;
  title: string;
  suffix: string;
  lineClassName?: string;
  className?: string;
  /** The layer of the word being shown. The others are laid out but not visible. */
  active: boolean;
  /** The active layer while the word types. */
  live: boolean;
  /** The word is complete, so the full stop is drawn. */
  settled: boolean;
  hasCaret: boolean;
  characters: MotionValue<number>;
}

/**
 * The whole sentence for one word. The word is always a single, complete text node, so it is shaped and wrapped exactly
 * like the finished sentence at every moment. While it types, the part not typed yet is hidden by a highlight that
 * only makes those letters transparent, and the cursor is moved to the end of the typed letters with a transform.
 * Neither changes the layout.
 */
function TypewriterLayer({ lead, title, suffix, lineClassName, className, active, live, settled, hasCaret, characters }: TypewriterLayerProps) {
  const layerRef = React.useRef<HTMLParagraphElement>(null);
  const wordRef = React.useRef<HTMLSpanElement>(null);
  const caretRef = React.useRef<HTMLSpanElement>(null);

  React.useLayoutEffect(() => {
    if (!live) return undefined;
    const layer = layerRef.current;
    const caret = caretRef.current;
    const text = wordRef.current?.firstChild;
    if (!layer || !caret || !(text instanceof Text)) return undefined;

    const rest = new Range();
    const probe = new Range();
    const highlight = restHighlight();
    highlight.add(rest);

    /** Moves the cursor to the end of the typed letters (the start of the word while nothing is typed). */
    const place = (typed: number): void => {
      if (text.length === 0) return;
      probe.setStart(text, typed > 0 ? typed - 1 : 0);
      probe.setEnd(text, typed > 0 ? typed : 1);
      const rects = probe.getClientRects();
      const rect = typed > 0 ? rects[rects.length - 1] : rects[0];
      if (!rect) return;
      const box = layer.getBoundingClientRect();
      // An entrance animation may scale the layer: measure in the layer's own pixels.
      const scale = layer.offsetWidth > 0 ? box.width / layer.offsetWidth : 1;
      const x = ((typed > 0 ? rect.right : rect.left) - box.left) / scale;
      const y = (rect.top + rect.height / 2 - box.top) / scale;
      caret.style.transform = `translate(${x}px, ${y}px)`;
      caret.dataset.placed = "true";
    };

    const apply = (latest: number): void => {
      const typed = Math.min(text.length, Math.max(0, Math.round(latest)));
      rest.setStart(text, typed);
      rest.setEnd(text, text.length);
      place(typed);
    };

    const refresh = () => apply(characters.get());
    refresh();
    const stop = characters.on("change", apply);
    // The cursor lies outside the flow, so a new layout (a resized window, a web font arriving) has to be followed.
    const resize = new ResizeObserver(refresh);
    resize.observe(layer);
    document.fonts.addEventListener("loadingdone", refresh);
    return () => {
      stop();
      resize.disconnect();
      document.fonts.removeEventListener("loadingdone", refresh);
      highlight.delete(rest);
      delete caret.dataset.placed;
    };
  }, [live, title, characters]);

  return (
    <p
      ref={layerRef}
      aria-hidden="true"
      className={`relative col-start-1 row-start-1 ${lineClassName ?? ""} ${active ? "" : "invisible"}`}
    >
      {lead}{" "}
      <span ref={wordRef} className={className}>
        {title}
      </span>
      {suffix && <span className={suffixClass(hasCaret, live && !settled)}>{suffix}</span>}
      {live && <span ref={caretRef} className={`${CARET_DRAWN} ${className ?? ""}`} />}
    </p>
  );
}

/**
 * A sentence that ends in a word which types itself, holds, erases and gives way to the next. With reduced
 * motion, motion switched off or a single word it shows the first word and nothing moves. The animated
 * characters are hidden from assistive technology and the sentence with the first word is announced instead,
 * so a screen reader never hears half-typed text.
 *
 * Typing never changes the layout. There is one layer of the whole sentence for every word, all in the same
 * grid cell, so the cell is as tall as the longest case and each layer is laid out once, with its word complete.
 * Only the layer of the current word is visible. In it the word is one unbroken text node, so the browser shapes
 * and wraps it exactly as it does the finished sentence (a word split into typed and untyped parts loses the
 * kerning between the two and can wrap onto another line); the untyped letters are made transparent by a highlight,
 * and the cursor follows the typed letters by transform. The full stop sits after the word, where it will end up,
 * and is only drawn once the word is complete: a visible text that followed the typed letters would change line
 * whenever the word wraps, and the browser scores that as a layout shift. Moving on to the next word only swaps
 * which layer is visible, so the content below keeps its place and the browser reports no layout shift.
 * Render this inside an element that is a grid.
 */
export function TypewriterText({ lead, words, lineClassName, className, suffix = "" }: TypewriterTextProps) {
  const { level } = useMotionSettings();
  const prefersReducedMotion = React.useSyncExternalStore(
    subscribeToReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot,
  );
  const canHideRange = React.useSyncExternalStore(subscribeToNothing, getHighlightSupport, getHighlightSupportOnServer);
  const animated = words.length > 1 && level !== "off" && !prefersReducedMotion && canHideRange;
  const hasCaret = words.length > 1;

  const [wordIndex, setWordIndex] = React.useState(0);
  /** True while the word is fully typed (and at rest before the first cycle); the full stop is only drawn then. */
  const [settled, setSettled] = React.useState(true);
  const characters = useMotionValue(words[0]?.length ?? 0);

  React.useEffect(() => {
    if (!animated) return;
    let cancelled = false;
    let current: { stop: () => void } | undefined;

    async function run(startAt: number) {
      let index = startAt;
      while (!cancelled) {
        const next = words[index % words.length];
        setWordIndex(index % words.length);
        setSettled(false);
        characters.set(0);
        current = animate(characters, next.length, {
          duration: next.length * SECONDS_PER_CHARACTER,
          ease: "linear",
        });
        await current;
        setSettled(true);
        current = wait(HOLD_SECONDS);
        await current;
        setSettled(false);
        current = animate(characters, 0, {
          duration: next.length * SECONDS_PER_CHARACTER * 0.5,
          ease: "linear",
        });
        await current;
        index += 1;
      }
    }

    void run(1);
    return () => {
      cancelled = true;
      current?.stop();
    };
  }, [animated, words, characters]);

  // Still, the first word is the visible layer; animated, it is the word being typed.
  const activeIndex = animated ? wordIndex : 0;

  return (
    <>
      <p className="sr-only">
        {lead} {words[0]}
        {suffix}
      </p>
      {words.map((title, index) => (
        <TypewriterLayer
          key={title}
          lead={lead}
          title={title}
          suffix={suffix}
          lineClassName={lineClassName}
          className={className}
          active={index === activeIndex}
          live={index === activeIndex && animated}
          settled={settled}
          hasCaret={hasCaret}
          characters={characters}
        />
      ))}
    </>
  );
}
