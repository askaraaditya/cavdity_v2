/**
 * A colour as a small square next to its value. The square is an SVG whose
 * fill attribute carries the template's own colour, so no inline style is
 * needed. A token the template does not declare says so instead of showing a
 * guessed colour.
 */
export function ColorSwatch({ value }: { value: string | null }) {
  if (!value) return <span className="text-[var(--color-text-subtle)]">not declared</span>;
  return (
    <span className="inline-flex items-center gap-2">
      <svg aria-hidden="true" focusable="false" viewBox="0 0 16 16" className="h-4 w-4 shrink-0 rounded-[var(--radius-sm)] ring-1 ring-[var(--color-border-strong)]">
        <rect width="16" height="16" fill={value} />
      </svg>
      <code className="text-xs text-[var(--color-text)] [overflow-wrap:anywhere]">{value}</code>
    </span>
  );
}
