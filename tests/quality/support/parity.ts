import type { LayoutBox } from "./page-scripts";

/** The height difference, in pixels, above which an element counts as laid out differently in the two pages. */
export const HEIGHT_TOLERANCE_PX = 1;

export interface ParityOrigins {
  /** Positions (in document order) of the elements that start a visible difference within the first screen. */
  moved: number[];
  /** Positions of differing elements set in an optional-display alias family: they are never swapped after the page is drawn, so they cannot move it. */
  notSwapped: number[];
}

/**
 * Compares the boxes of one page laid out with the web fonts and the same page laid out with the fallback faces, element by element.
 *
 * An element is the origin of a change when its height differs by more than HEIGHT_TOLERANCE_PX and no element inside it differs; its
 * parents differ because of it. Only what ends within the first screen moves anything the visitor can see, so a taller element is
 * left out (it is a parent of the real cause). The pages must have the same number of elements; the caller checks that.
 */
export function findParityOrigins(withWeb: readonly LayoutBox[], without: readonly LayoutBox[], screenHeight: number): ParityOrigins {
  const differs = withWeb.map((box, index) => !box.skip && !without[index].skip && Math.abs(box.height - without[index].height) > HEIGHT_TOLERANCE_PX);
  const hasDifferingChild = new Set<number>();
  withWeb.forEach((box, index) => {
    if (differs[index] && box.parent >= 0) hasDifferingChild.add(box.parent);
  });
  const moved: number[] = [];
  const notSwapped: number[] = [];
  withWeb.forEach((box, index) => {
    if (!differs[index] || hasDifferingChild.has(index)) return;
    if (box.noSwap && without[index].noSwap) {
      notSwapped.push(index);
      return;
    }
    if (Math.min(box.top + box.height, without[index].top + without[index].height) > screenHeight) return;
    moved.push(index);
  });
  return { moved, notSwapped };
}

/**
 * Whether two readings of the same page describe the same layout: the same elements with the same heights (to the tenth of a pixel
 * the readings are rounded to). Positions are left out on purpose: an entrance or looping animation moves an element without changing
 * its box, and the parity of the boxes is what the scan compares.
 */
export function sameLayout(first: readonly LayoutBox[], second: readonly LayoutBox[]): boolean {
  return first.length === second.length && first.every((box, index) => box.height === second[index].height);
}
