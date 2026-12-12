/**
 * Uses the template's font faces once, out of sight, from the first byte of the page.
 *
 * A browser loads a web font lazily: it fetches the file, but it only builds the face the first time some text
 * needs it. The page content arrives a moment after the shell (it is streamed), so without this the headline
 * is laid out in the fallback font, the face is then built, and the headline reflows in the real font and
 * pushes everything below it down (layout shift). The shell already contains these few characters, so every
 * face is built before the content is drawn and the headline is laid out once.
 *
 * The text is hidden from sight, from assistive technology and from pointer events, and it takes no room.
 * A variable font is one file for all weights; the weights listed cover the static families that a few
 * templates use for headings and body text.
 */
export function FontWarmup() {
  return (
    <div aria-hidden="true" data-font-warmup="" className="pointer-events-none absolute -left-[9999px] top-0 whitespace-nowrap opacity-0">
      <span className="font-display font-[weight:var(--display-weight)]">Aa&amp;</span>
      <span className="font-display font-semibold">Aa&amp;</span>
      <span className="font-display font-bold">Aa&amp;</span>
      <span className="font-sans">Aa&amp;</span>
      <span className="font-sans font-medium">Aa&amp;</span>
      <span className="font-sans font-bold">Aa&amp;</span>
      <span className="font-accent">Aa&amp;</span>
    </div>
  );
}
