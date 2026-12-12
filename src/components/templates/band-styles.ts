/**
 * Class names for buttons that sit on a coloured band (hero, call to action).
 * They live in a plain module, not in a client component, so server components
 * such as the call to action can import them as ordinary strings.
 */

/** Fill and text of the main button on a band. Both colours come from the template's band tokens. */
export const BAND_PRIMARY =
  "bg-[var(--band-cta-bg)] text-[var(--band-cta-fg)] hover:bg-[var(--band-cta-bg)]/90";

/** The secondary button on a band: an outline in the band's own text colour. */
export const BAND_SECONDARY =
  "border-[var(--band-border)] bg-transparent text-[var(--band-text)] hover:text-[var(--band-text)]";
