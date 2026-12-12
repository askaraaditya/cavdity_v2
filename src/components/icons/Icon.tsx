import { GLYPHS, type GlyphName } from "@/components/icons/registry";
import { cn } from "@/lib/utils";

/**
 * Sizes by purpose, in px. One table so the same job always gets the same size
 * (see docs/DESIGN.md, "Icons and illustrations"). Pass a number only for a
 * one-off that no tier fits.
 *
 *   inline   14   next to running text, inside a badge
 *   sm       16   inside a small button or chip
 *   md       20   buttons, list rows, form fields (the default)
 *   nav      24   navigation, section headings
 *   lg       32   dashboard cards, empty-state headers
 *   feature  64   a feature or category on its own
 */
export const ICON_SIZES = { inline: 14, sm: 16, md: 20, nav: 24, lg: 32, feature: 64 } as const;
export type IconSizeName = keyof typeof ICON_SIZES;

export interface IconProps {
  name: GlyphName;
  size?: IconSizeName | number;
  /** Spoken name. Leave out for a decorative icon that sits beside text saying the same thing. */
  label?: string;
  className?: string;
}

/**
 * A built-in line icon. It is drawn from the registry on a 24 by 24 grid in the
 * current text colour, and its stroke weight, end caps and soft fill come from
 * the active template (src/app/icons.css), so one icon looks right in all of
 * them. Server-safe: no state, no effects, no client JavaScript.
 */
export function Icon({ name, size = "md", label, className }: IconProps) {
  const glyph = GLYPHS[name];
  const pixels = typeof size === "number" ? size : ICON_SIZES[size];
  const tinted = new Set<number>(glyph.tint ?? []);

  return (
    <svg
      viewBox="0 0 24 24"
      width={pixels}
      height={pixels}
      fill="none"
      stroke="currentColor"
      focusable="false"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      data-icon={name}
      data-icon-size={typeof size === "string" ? size : undefined}
      className={cn("icon shrink-0", className)}
    >
      {glyph.d.map((path, index) => (
        <path key={index} d={path} className={tinted.has(index) ? "icon-tinted" : undefined} />
      ))}
    </svg>
  );
}
