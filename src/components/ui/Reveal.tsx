"use client";

import * as React from "react";
import { useMotionSettings } from "@/components/MotionProvider";

interface RevealProps {
  children: React.ReactNode;
  /** Seconds to wait after the node scrolls into view. Used to stagger the items of a grid. */
  delay?: number;
  className?: string;
  as?: "div" | "li";
}

/** A node is revealed once it is this far inside the bottom edge of the screen. */
const ROOT_MARGIN = "0px 0px -8% 0px";
/**
 * The same nodes are also watched against the real screen edge. A node in the last
 * stretch of the page can never get 8% inside the screen however far the visitor
 * scrolls, so without this second watch it would stay hidden at the very bottom.
 */
const EDGE_ROOT_MARGIN = "0px";
/** Nodes that start above this share of the screen height are already in view and are left alone. */
const FOLD_RATIO = 0.92;

const REVEAL_ATTRIBUTE = "data-reveal";
const REVEAL_DELAY_PROPERTY = "--reveal-delay";

interface QueuedNode {
  node: HTMLElement;
  delay: number;
}

/** One observer serves every <Reveal> on the page: cheaper than one per node. */
let sharedObserver: IntersectionObserver | null = null;
let edgeObserver: IntersectionObserver | null = null;
const waiting: QueuedNode[] = [];
let flushScheduled = false;
/** Nodes that are hidden and still being watched: the ones the sweep below has to look at. */
const pendingNodes = new Set<HTMLElement>();
let sweepScheduled = false;
let sweepListening = false;

function markDone(node: HTMLElement): void {
  node.setAttribute(REVEAL_ATTRIBUTE, "done");
}

function show(node: HTMLElement): void {
  node.setAttribute(REVEAL_ATTRIBUTE, "shown");
  node.addEventListener("animationend", (event) => {
    // A child's own animation bubbles up here too: only the node's own end counts.
    if (event.target === node) markDone(node);
  });
}

/** Stops watching a node on both observers once it has been handled. */
function release(node: HTMLElement): void {
  sharedObserver?.unobserve(node);
  edgeObserver?.unobserve(node);
  pendingNodes.delete(node);
  if (pendingNodes.size === 0) stopSweepListening();
}

/**
 * An IntersectionObserver only reports a node when it crosses the screen edge between two frames. A node that a
 * fast scroll, a jump to an anchor or the End key carries from below the screen to above it in one step never
 * crosses, so it is never reported and would stay hidden for good. This reads where every hidden node is once per
 * frame after the page scrolls, and settles the ones that are already above the screen. All reads happen before
 * any write, so it costs one layout however many nodes are waiting.
 */
function sweep(): void {
  sweepScheduled = false;
  const passed: HTMLElement[] = [];
  const stale: HTMLElement[] = [];
  for (const node of pendingNodes) {
    if (!node.isConnected || node.getAttribute(REVEAL_ATTRIBUTE) !== "pending") stale.push(node);
    else if (node.getBoundingClientRect().bottom <= 0) passed.push(node);
  }
  for (const node of passed) markDone(node);
  for (const node of [...passed, ...stale]) release(node);
}

function scheduleSweep(): void {
  if (sweepScheduled) return;
  sweepScheduled = true;
  requestAnimationFrame(sweep);
}

function onVisibilityChange(): void {
  if (document.visibilityState === "visible") scheduleSweep();
}

function startSweepListening(): void {
  if (sweepListening) return;
  sweepListening = true;
  window.addEventListener("scroll", scheduleSweep, { passive: true });
  document.addEventListener("visibilitychange", onVisibilityChange);
}

function stopSweepListening(): void {
  if (!sweepListening) return;
  sweepListening = false;
  window.removeEventListener("scroll", scheduleSweep);
  document.removeEventListener("visibilitychange", onVisibilityChange);
}

function onIntersect(entries: IntersectionObserverEntry[]): void {
  for (const entry of entries) {
    if (!(entry.target instanceof HTMLElement)) continue;
    // Whichever observer sees the node first handles it; the other must not replay the entrance.
    if (entry.target.getAttribute(REVEAL_ATTRIBUTE) !== "pending") {
      release(entry.target);
      continue;
    }
    if (entry.isIntersecting) {
      show(entry.target);
      release(entry.target);
    } else if (entry.boundingClientRect.top < 0) {
      // Scrolled past before it was ever seen (a fast jump): show it without a replay nobody would see.
      markDone(entry.target);
      release(entry.target);
    }
  }
  // The same scroll may also have carried other nodes past the screen without a report.
  scheduleSweep();
}

function watch(node: HTMLElement): void {
  sharedObserver ??= new IntersectionObserver(onIntersect, { rootMargin: ROOT_MARGIN, threshold: 0.01 });
  edgeObserver ??= new IntersectionObserver(onIntersect, { rootMargin: EDGE_ROOT_MARGIN, threshold: 0.01 });
  sharedObserver.observe(node);
  edgeObserver.observe(node);
  pendingNodes.add(node);
  startSweepListening();
}

/**
 * Reads every queued node's position first and only then writes, so many
 * nodes mounting together cost one layout instead of one each.
 */
function flush(): void {
  flushScheduled = false;
  const batch = waiting.splice(0, waiting.length);
  const fold = window.innerHeight * FOLD_RATIO;
  const belowFold = batch.filter(({ node }) => node.isConnected && node.getBoundingClientRect().top > fold);
  for (const { node, delay } of belowFold) {
    node.style.setProperty(REVEAL_DELAY_PROPERTY, `${delay}s`);
    node.setAttribute(REVEAL_ATTRIBUTE, "pending");
    watch(node);
  }
}

function enqueue(node: HTMLElement, delay: number): () => void {
  // Already handled (React runs a ref twice in development): never hide a node that was shown.
  if (node.hasAttribute(REVEAL_ATTRIBUTE)) return () => undefined;
  waiting.push({ node, delay });
  if (!flushScheduled) {
    flushScheduled = true;
    // A microtask runs before the browser paints, so nothing below the fold flashes into view first.
    queueMicrotask(flush);
  }
  return () => release(node);
}

/**
 * Brings content into place as it scrolls into view, in the entrance effect
 * the admin picked (or the active template's own: see src/lib/scroll.ts and
 * src/app/scroll.css). The server HTML is fully visible. Only after the page
 * is interactive are nodes that sit below the fold hidden, then revealed one
 * by one as they near the screen. Nodes already on screen, scrolled past, or
 * everything when animation is off or the visitor prefers reduced motion, are
 * never hidden.
 */
export function Reveal({ children, delay = 0, className, as = "div" }: RevealProps) {
  const { level } = useMotionSettings();
  const Tag = as;

  const attach = React.useCallback(
    (node: HTMLElement | null) => {
      if (!node || level === "off") return undefined;
      if (typeof IntersectionObserver === "undefined") return undefined;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
      return enqueue(node, delay);
    },
    [delay, level],
  );

  return (
    <Tag ref={attach} className={className}>
      {children}
    </Tag>
  );
}
