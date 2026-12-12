import { contrastRatio, AA_TEXT_RATIO } from "@/lib/contrast";
import { primaryFamily, type TemplateDesignSystem } from "@/lib/template-design";
import { ColorSwatch } from "@/components/admin/manager/ColorSwatch";
import { cn } from "@/lib/utils";

/** One row: what is compared, and what each template has. */
interface CompareRow {
  label: string;
  a: React.ReactNode;
  b: React.ReactNode;
}

function plain(value: string | number | null): React.ReactNode {
  if (value === null || value === "") return <span className="text-[var(--color-text-subtle)]">not declared</span>;
  return <code className="text-xs text-[var(--color-text)] [overflow-wrap:anywhere]">{value}</code>;
}

function ratio(design: TemplateDesignSystem, mode: "light" | "dark"): React.ReactNode {
  const value = contrastRatio(design.colors[mode].text, design.colors[mode].background);
  if (value === null) return <span className="text-[var(--color-text-subtle)]">not a plain colour</span>;
  return <span className={cn("text-xs font-medium", value >= AA_TEXT_RATIO ? "text-success" : "text-danger")}>{value.toFixed(2)} to 1</span>;
}

function rowsOf(a: TemplateDesignSystem, b: TemplateDesignSystem): CompareRow[] {
  const color = (mode: "light" | "dark", key: keyof TemplateDesignSystem["colors"]["light"], label: string): CompareRow => ({
    label,
    a: <ColorSwatch value={a.colors[mode][key]} />,
    b: <ColorSwatch value={b.colors[mode][key]} />,
  });
  return [
    { label: "Reference page", a: plain(a.sourcePdfPage === null ? "none" : `page ${a.sourcePdfPage}`), b: plain(b.sourcePdfPage === null ? "none" : `page ${b.sourcePdfPage}`) },
    { label: "Heading face", a: plain(primaryFamily(a.typography.heading)), b: plain(primaryFamily(b.typography.heading)) },
    { label: "Body face", a: plain(primaryFamily(a.typography.body)), b: plain(primaryFamily(b.typography.body)) },
    { label: "Heading weight", a: plain(a.typography.displayWeight), b: plain(b.typography.displayWeight) },
    { label: "Content width", a: plain(a.layout.container), b: plain(b.layout.container) },
    { label: "Navigation height", a: plain(a.layout.navHeight), b: plain(b.layout.navHeight) },
    { label: "Large corner radius", a: plain(a.layout.radiusLg), b: plain(b.layout.radiusLg) },
    { label: "Enter animation", a: plain(a.animation.durationMs === null ? null : `${a.animation.durationMs} ms`), b: plain(b.animation.durationMs === null ? null : `${b.animation.durationMs} ms`) },
    color("light", "background", "Background, light"),
    color("light", "text", "Text, light"),
    color("light", "primary", "Primary, light"),
    color("light", "accent", "Accent, light"),
    { label: "Text on background, light", a: ratio(a, "light"), b: ratio(b, "light") },
    color("dark", "background", "Background, dark"),
    color("dark", "text", "Text, dark"),
    color("dark", "primary", "Primary, dark"),
    color("dark", "accent", "Accent, dark"),
    { label: "Text on background, dark", a: ratio(a, "dark"), b: ratio(b, "dark") },
  ];
}

/** Two templates' design tokens side by side, read from their stylesheets. */
export function CompareTable({ a, b, extraRows = [] }: { a: TemplateDesignSystem; b: TemplateDesignSystem; extraRows?: readonly CompareRow[] }) {
  const rows = [...extraRows, ...rowsOf(a, b)];
  return (
    // A table that scrolls sideways on a narrow screen must be reachable by keyboard, so it is a labelled, focusable region.
    <div
      role="region"
      aria-label={`Design tokens of ${a.name} and ${b.name}, scrollable`}
      tabIndex={0}
      className="overflow-x-auto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-link)]"
    >
      <table className="w-full min-w-[32rem] text-sm">
        <caption className="sr-only">
          Design tokens of {a.name} and {b.name}
        </caption>
        <thead>
          <tr className="border-b border-[var(--color-border-strong)] text-start">
            <th scope="col" className="py-2 pe-3 text-start font-medium text-[var(--color-text-muted)]">
              Token
            </th>
            <th scope="col" className="py-2 pe-3 text-start font-semibold text-[var(--color-text)]">
              {a.name}
            </th>
            <th scope="col" className="py-2 text-start font-semibold text-[var(--color-text)]">
              {b.name}
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--color-border)]">
          {rows.map((row) => (
            <tr key={row.label}>
              <th scope="row" className="py-2 pe-3 text-start font-normal text-[var(--color-text-muted)]">
                {row.label}
              </th>
              <td className="py-2 pe-3 align-top">{row.a}</td>
              <td className="py-2 align-top">{row.b}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export type { CompareRow };
