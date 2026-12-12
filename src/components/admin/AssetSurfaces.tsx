import type { ReactNode } from "react";

/**
 * Shows one picture the way visitors will meet it: on a light and on a dark
 * surface, at the sizes the site uses. Each surface carries its own colour
 * mode, so both are always visible whatever mode the admin is in. A picture
 * that follows the theme (it paints in the text colour) turns dark on the
 * light surface and light on the dark one; a picture with its own colours
 * stays as it is on both.
 *
 * `draw` is called once per tile, with a key that is unique on the page, so
 * the same artwork can sit in every tile without sharing ids.
 */

const SURFACES = [
  { mode: "light", label: "Light surface" },
  { mode: "dark", label: "Dark surface" },
] as const;

export const PREVIEW_SIZES = [16, 24, 32, 64, 96] as const;

interface AssetSurfacesProps {
  draw: (size: number, key: string) => ReactNode;
  sizes?: readonly number[];
}

export function AssetSurfaces({ draw, sizes = PREVIEW_SIZES }: AssetSurfacesProps) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {SURFACES.map(({ mode, label }) => (
        <div
          key={mode}
          data-scope="preview"
          data-theme="default"
          data-components="glass"
          data-accent="blue"
          data-mode={mode}
          className="theme-scope min-w-0 rounded-[var(--radius-lg)] border border-[var(--color-border)] p-4"
        >
          <p className="text-xs font-medium text-[var(--color-text-muted)]">{label}</p>
          <ul className="mt-3 flex flex-wrap items-end gap-5 text-[var(--color-text)]">
            {sizes.map((size) => (
              <li key={size} className="flex flex-col items-center gap-1.5">
                {draw(size, `${mode}-${size}`)}
                <span className="text-[10px] text-[var(--color-text-subtle)]">{size} px</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
