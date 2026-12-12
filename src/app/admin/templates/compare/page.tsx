import Link from "next/link";
import { TEMPLATE_OPTIONS, TEMPLATE_VALUES, type Template } from "@/lib/appearance";
import { LAYOUT_LABELS, TEMPLATE_LAYOUTS } from "@/lib/section-layouts";
import { SECTION_LABELS, supportedSections } from "@/lib/sections";
import { getDesignSystem } from "@/lib/template-design";
import { templateStatus } from "@/lib/template-registry";
import { getSavedAppearance } from "@/lib/queries/appearance";
import { Container } from "@/components/ui/Container";
import { GlassCard } from "@/components/ui/GlassCard";
import { Button } from "@/components/ui/Button";
import { PageHeader } from "@/components/admin/PageHeader";
import { BuildStatusBadge } from "@/components/admin/manager/BuildStatusBadge";
import { CompareTable, type CompareRow } from "@/components/admin/manager/CompareTable";
import { PreviewPanel, type PreviewPartOption } from "@/components/admin/manager/PreviewPanel";

export const dynamic = "force-dynamic";

const SELECT =
  "h-10 w-full rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] px-3 text-sm text-[var(--color-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-link)]";

function pick(raw: string | undefined): Template | null {
  return TEMPLATE_VALUES.find((value) => value === raw) ?? null;
}

function partsOf(template: Template): PreviewPartOption[] {
  return [
    { value: "page", label: "Whole page" },
    { value: "hero", label: "Hero" },
    ...supportedSections(template).map((id) => ({ value: id, label: SECTION_LABELS[id] })),
    { value: "contact", label: "Contact" },
    { value: "footer", label: "Footer" },
  ];
}

function nameOf(template: Template): string {
  return TEMPLATE_OPTIONS.find((option) => option.value === template)?.label ?? template;
}

export default async function CompareTemplatesPage({ searchParams }: { searchParams: Promise<{ a?: string; b?: string }> }) {
  const params = await searchParams;
  const saved = await getSavedAppearance();

  const a = pick(params.a) ?? saved.template;
  const fallbackB = TEMPLATE_VALUES.find((value) => value !== a) ?? a;
  const picked = pick(params.b);
  const b = picked ?? fallbackB;

  const designA = getDesignSystem(a);
  const designB = getDesignSystem(b);

  const layoutRow = (label: string, key: keyof (typeof LAYOUT_LABELS)): CompareRow => {
    const labels = LAYOUT_LABELS[key] as Record<string, string>;
    const la = TEMPLATE_LAYOUTS[a][key];
    const lb = TEMPLATE_LAYOUTS[b][key];
    return {
      label,
      a: <span className="text-xs text-[var(--color-text)]">{labels[la]}</span>,
      b: <span className="text-xs text-[var(--color-text)]">{labels[lb]}</span>,
    };
  };

  const extraRows: CompareRow[] = [
    {
      label: "Status",
      a: <BuildStatusBadge status={templateStatus(a)} />,
      b: <BuildStatusBadge status={templateStatus(b)} />,
    },
    { label: "Sections it supports", a: <span className="text-xs text-[var(--color-text)]">{supportedSections(a).length}</span>, b: <span className="text-xs text-[var(--color-text)]">{supportedSections(b).length}</span> },
    layoutRow("About", "about"),
    layoutRow("Experience", "experience"),
    layoutRow("Contact", "contact"),
    layoutRow("Footer", "footer"),
  ];

  return (
    <Container size="form" className="max-w-6xl">
      <PageHeader
        title="Compare two templates"
        description="Their design tokens read from the stylesheet, and the real page of each next to the other. Nothing here changes the live site."
        breadcrumbs={[{ label: "Templates", href: "/admin/templates" }, { label: "Manager", href: "/admin/templates/manager" }, { label: "Compare" }]}
      />

      <GlassCard className="mb-8">
        <form method="get" className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <div>
            <label htmlFor="compare-a" className="mb-1 block text-sm font-medium text-[var(--color-text)]">
              First template
            </label>
            <select id="compare-a" name="a" defaultValue={a} className={SELECT}>
              {TEMPLATE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="compare-b" className="mb-1 block text-sm font-medium text-[var(--color-text)]">
              Second template
            </label>
            <select id="compare-b" name="b" defaultValue={b} className={SELECT}>
              {TEMPLATE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <Button type="submit">Compare</Button>
        </form>
      </GlassCard>

      <section aria-labelledby="tokens-heading" className="mb-8">
        <GlassCard className="min-w-0 space-y-4">
          <h2 id="tokens-heading" className="font-display text-xl font-semibold text-[var(--color-text)]">
            Design tokens
          </h2>
          <CompareTable a={designA} b={designB} extraRows={extraRows} />
          <p className="text-xs text-[var(--color-text-subtle)]">
            Values come from each template&apos;s stylesheet. Open a template&apos;s own page ({" "}
            <Link href={`/admin/templates/${a}`} className="text-[var(--color-link)] underline underline-offset-2">
              {nameOf(a)}
            </Link>
            ,{" "}
            <Link href={`/admin/templates/${b}`} className="text-[var(--color-link)] underline underline-offset-2">
              {nameOf(b)}
            </Link>
            ) for the full inspector.
          </p>
        </GlassCard>
      </section>

      <section aria-labelledby="pages-heading" className="mb-8">
        <h2 id="pages-heading" className="mb-4 font-display text-xl font-semibold text-[var(--color-text)]">
          The pages side by side
        </h2>
        <div className="grid gap-6 xl:grid-cols-2">
          <GlassCard className="min-w-0 space-y-3">
            <h3 className="font-display text-lg font-semibold text-[var(--color-text)]">{nameOf(a)}</h3>
            <PreviewPanel template={a} parts={partsOf(a)} label={nameOf(a)} />
          </GlassCard>
          <GlassCard className="min-w-0 space-y-3">
            <h3 className="font-display text-lg font-semibold text-[var(--color-text)]">{nameOf(b)}</h3>
            <PreviewPanel template={b} parts={partsOf(b)} label={nameOf(b)} />
          </GlassCard>
        </div>
      </section>
    </Container>
  );
}
