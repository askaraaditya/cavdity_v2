import { TEMPLATE_SOURCE } from "@/lib/template-registry";
import { AA_TEXT_RATIO, contrastRatio } from "@/lib/contrast";
import { MOTION_RANGES, primaryFamily, type TemplateColorTokens, type TemplateDesignSystem } from "@/lib/template-design";
import { cn } from "@/lib/utils";
import { ColorSwatch } from "@/components/admin/manager/ColorSwatch";

/**
 * The Design Inspector: one template's design system as the stylesheet
 * declares it, with where it came from and how far each number can be trusted.
 * A token the template does not declare is shown as "not declared", never as a
 * default somebody guessed.
 */

type ColorKey = Exclude<keyof TemplateColorTokens, `band${string}`>;

const COLOR_ROWS: readonly { key: ColorKey; label: string }[] = [
  { key: "background", label: "Background" },
  { key: "backgroundElevated", label: "Elevated background" },
  { key: "surface", label: "Surface" },
  { key: "text", label: "Text" },
  { key: "textMuted", label: "Muted text" },
  { key: "textSubtle", label: "Subtle text" },
  { key: "primary", label: "Primary" },
  { key: "onPrimary", label: "Text on primary" },
  { key: "accent", label: "Accent" },
  { key: "link", label: "Link" },
  { key: "border", label: "Border" },
  { key: "borderStrong", label: "Strong border" },
  { key: "success", label: "Success" },
  { key: "danger", label: "Danger" },
];

const BAND_ROWS: readonly { key: keyof TemplateColorTokens; label: string }[] = [
  { key: "bandBackground", label: "Band start" },
  { key: "bandBackgroundEnd", label: "Band end" },
  { key: "bandText", label: "Band text" },
  { key: "bandHighlight", label: "Band highlight" },
  { key: "bandSurface", label: "Card on band" },
  { key: "bandOnSurface", label: "Text on card" },
];

/** The pairs the inspector reports a ratio for. The contrast gate checks far more; these are the ones a reader asks about first. */
const PAIRS: readonly { label: string; foreground: keyof TemplateColorTokens; background: keyof TemplateColorTokens }[] = [
  { label: "Text on background", foreground: "text", background: "background" },
  { label: "Muted text on background", foreground: "textMuted", background: "background" },
  { label: "Text on surface", foreground: "text", background: "surface" },
  { label: "Link on background", foreground: "link", background: "background" },
  { label: "Text on primary", foreground: "onPrimary", background: "primary" },
];

function Value({ value }: { value: string | number | null }) {
  if (value === null || value === "") return <span className="text-[var(--color-text-subtle)]">not declared</span>;
  return <code className="text-xs text-[var(--color-text)] [overflow-wrap:anywhere]">{value}</code>;
}

function Table({ caption, children }: { caption: string; children: React.ReactNode }) {
  return (
    // A table that scrolls sideways on a narrow screen must be reachable by keyboard, so it is a labelled, focusable region.
    <div
      role="region"
      aria-label={`${caption}, scrollable`}
      tabIndex={0}
      className="overflow-x-auto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-link)]"
    >
      <table className="w-full min-w-[20rem] text-sm">
        <caption className="mb-2 text-start text-sm font-semibold text-[var(--color-text)]">{caption}</caption>
        <tbody className="divide-y divide-[var(--color-border)]">{children}</tbody>
      </table>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <tr>
      <th scope="row" className="w-2/5 py-2 pe-3 text-start font-normal text-[var(--color-text-muted)]">
        {label}
      </th>
      <td className="py-2">{children}</td>
    </tr>
  );
}

function ColorTable({ caption, colors, rows }: { caption: string; colors: TemplateColorTokens; rows: readonly { key: keyof TemplateColorTokens; label: string }[] }) {
  return (
    <Table caption={caption}>
      {rows.map((row) => (
        <Row key={row.key} label={row.label}>
          <ColorSwatch value={colors[row.key]} />
        </Row>
      ))}
    </Table>
  );
}

export function DesignInspector({ design }: { design: TemplateDesignSystem }) {
  const source = TEMPLATE_SOURCE[design.id];
  const hasBand = design.colors.light.bandBackground !== null;
  const { animation, layout, typography } = design;

  return (
    <div className="space-y-10">
      <section aria-labelledby="inspector-source" className="space-y-3">
        <h3 id="inspector-source" className="font-display text-lg font-semibold text-[var(--color-text)]">
          Source
        </h3>
        <p className="text-sm text-[var(--color-text-muted)]">
          {source.origin}
          {design.sourcePdfPage !== null ? "." : ", so there is no page to compare it with."}
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <p className="text-sm font-medium text-[var(--color-text)]">Measured</p>
            {source.measured.length > 0 ? (
              <ul className="mt-1 list-disc space-y-0.5 ps-5 text-sm text-[var(--color-text-muted)]">
                {source.measured.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            ) : (
              <p className="mt-1 text-sm text-[var(--color-text-muted)]">Nothing was measured from a reference page.</p>
            )}
          </div>
          <div>
            <p className="text-sm font-medium text-[var(--color-text)]">Estimated, so it can be off</p>
            <ul className="mt-1 list-disc space-y-0.5 ps-5 text-sm text-[var(--color-text-muted)]">
              {source.estimated.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
        <p className="text-xs text-[var(--color-text-subtle)]">
          The reference pages are small raster images, not vector files, so no font or exact size can be read out of them. Fonts here are the nearest free faces.
        </p>
      </section>

      <section aria-labelledby="inspector-colours" className="space-y-4">
        <h3 id="inspector-colours" className="font-display text-lg font-semibold text-[var(--color-text)]">
          Colours
        </h3>
        <div className="grid gap-6 lg:grid-cols-2">
          <ColorTable caption="Light mode" colors={design.colors.light} rows={COLOR_ROWS} />
          <ColorTable caption="Dark mode" colors={design.colors.dark} rows={COLOR_ROWS} />
        </div>
        {hasBand && (
          <div className="grid gap-6 lg:grid-cols-2">
            <ColorTable caption="Coloured band, light mode" colors={design.colors.light} rows={BAND_ROWS} />
            <ColorTable caption="Coloured band, dark mode" colors={design.colors.dark} rows={BAND_ROWS} />
          </div>
        )}
      </section>

      <section aria-labelledby="inspector-contrast" className="space-y-3">
        <h3 id="inspector-contrast" className="font-display text-lg font-semibold text-[var(--color-text)]">
          Contrast of the main pairs
        </h3>
        <div className="grid gap-6 lg:grid-cols-2">
          {(["light", "dark"] as const).map((mode) => (
            <Table key={mode} caption={mode === "light" ? "Light mode" : "Dark mode"}>
              {PAIRS.map((pair) => {
                const ratio = contrastRatio(design.colors[mode][pair.foreground], design.colors[mode][pair.background]);
                const ok = ratio !== null && ratio >= AA_TEXT_RATIO;
                return (
                  <Row key={pair.label} label={pair.label}>
                    {ratio === null ? (
                      <span className="text-[var(--color-text-subtle)]">not a plain colour</span>
                    ) : (
                      <span className={cn("text-xs font-medium", ok ? "text-success" : "text-danger")}>
                        {ratio.toFixed(2)} to 1, {ok ? "meets" : "below"} AA
                      </span>
                    )}
                  </Row>
                );
              })}
            </Table>
          ))}
        </div>
        <p className="text-xs text-[var(--color-text-subtle)]">
          The full gate (<code>npm run check:contrast</code>) checks every text role on every surface it can sit on, not only these pairs.
        </p>
      </section>

      <section aria-labelledby="inspector-type" className="space-y-3">
        <h3 id="inspector-type" className="font-display text-lg font-semibold text-[var(--color-text)]">
          Typography
        </h3>
        <Table caption="Faces and weights">
          <Row label="Heading face">
            <Value value={primaryFamily(typography.heading)} />
          </Row>
          <Row label="Body face">
            <Value value={primaryFamily(typography.body)} />
          </Row>
          <Row label="Accent face">
            <Value value={primaryFamily(typography.accent)} />
          </Row>
          <Row label="Heading weight">
            <Value value={typography.displayWeight} />
          </Row>
          <Row label="Heading letter spacing">
            <Value value={typography.headingTracking} />
          </Row>
          <Row label="Heading case">
            <Value value={typography.displayTransform} />
          </Row>
        </Table>
      </section>

      <section aria-labelledby="inspector-layout" className="space-y-3">
        <h3 id="inspector-layout" className="font-display text-lg font-semibold text-[var(--color-text)]">
          Layout
        </h3>
        <Table caption="Sizes">
          <Row label="Content width">
            <Value value={layout.container} />
          </Row>
          <Row label="Navigation height">
            <Value value={layout.navHeight} />
          </Row>
          <Row label="Space between sections">
            <Value value={layout.sectionGap} />
          </Row>
          <Row label="Side padding">
            <Value value={layout.pad} />
          </Row>
          <Row label="Corner radius, small to extra large">
            <Value value={[layout.radiusSm, layout.radiusMd, layout.radiusLg, layout.radiusXl].filter(Boolean).join(", ") || null} />
          </Row>
        </Table>
      </section>

      <section aria-labelledby="inspector-motion" className="space-y-3">
        <h3 id="inspector-motion" className="font-display text-lg font-semibold text-[var(--color-text)]">
          Animation
        </h3>
        <Table caption="Timing">
          <Row label={`Enter, ${MOTION_RANGES.durationMs.min} to ${MOTION_RANGES.durationMs.max} ms`}>
            <Value value={animation.durationMs === null ? null : `${animation.durationMs} ms`} />
          </Row>
          <Row label={`Stagger, ${MOTION_RANGES.staggerMs.min} to ${MOTION_RANGES.staggerMs.max} ms`}>
            <Value value={animation.staggerMs === null ? null : `${animation.staggerMs} ms`} />
          </Row>
          <Row label={`Hover, ${MOTION_RANGES.hoverMs.min} to ${MOTION_RANGES.hoverMs.max} ms`}>
            <Value value={animation.hoverMs === null ? null : `${animation.hoverMs} ms`} />
          </Row>
          <Row label="Easing">
            <Value value={animation.ease} />
          </Row>
        </Table>
        <p className="text-xs text-[var(--color-text-subtle)]">
          Every template turns its motion off for visitors who ask their device to reduce motion.
        </p>
      </section>
    </div>
  );
}
