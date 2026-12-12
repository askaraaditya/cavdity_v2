import Link from "next/link";
import { GitCompare } from "lucide-react";
import { TEMPLATE_OPTIONS, TEMPLATE_VALUES } from "@/lib/appearance";
import { REFERENCE_SLOTS, TEMPLATE_SOURCE, slotStatus, templateStatus } from "@/lib/template-registry";
import { getSavedAppearance } from "@/lib/queries/appearance";
import { listTemplatePresets } from "@/lib/queries/template-presets";
import { Container } from "@/components/ui/Container";
import { GlassCard } from "@/components/ui/GlassCard";
import { PageHeader } from "@/components/admin/PageHeader";
import { TemplateSlotCard } from "@/components/admin/manager/TemplateSlotCard";
import { TemplateOriginCard } from "@/components/admin/manager/TemplateOriginCard";
import { PresetList, type PresetSummary } from "@/components/admin/manager/PresetList";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

const FILTERS = [
  { value: "all", label: "All 45 pages" },
  { value: "built", label: "Built" },
  { value: "not-started", label: "Not started" },
] as const;
type Filter = (typeof FILTERS)[number]["value"];

const MODES = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
] as const;
type Mode = (typeof MODES)[number]["value"];

function parseFilter(raw: string | undefined): Filter {
  return FILTERS.find((item) => item.value === raw)?.value ?? "all";
}

function parseMode(raw: string | undefined): Mode {
  return MODES.find((item) => item.value === raw)?.value ?? "light";
}

const DATE = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "UTC" });

const CHIP =
  "inline-flex h-9 items-center rounded-[var(--radius-full)] border px-4 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-link)]";

export default async function TemplateManagerPage({ searchParams }: { searchParams: Promise<{ show?: string; mode?: string }> }) {
  const params = await searchParams;
  const filter = parseFilter(params.show);
  const mode = parseMode(params.mode);

  const [saved, presets] = await Promise.all([getSavedAppearance(), listTemplatePresets()]);
  const liveName = TEMPLATE_OPTIONS.find((option) => option.value === saved.template)?.label ?? saved.template;

  const slots = REFERENCE_SLOTS.filter((slot) => {
    if (filter === "built") return slot.template !== null;
    if (filter === "not-started") return slotStatus(slot) === "NOT STARTED";
    return true;
  });
  const builtFromPdf = REFERENCE_SLOTS.filter((slot) => slot.template !== null);
  const notStarted = REFERENCE_SLOTS.filter((slot) => slotStatus(slot) === "NOT STARTED");
  const photos = REFERENCE_SLOTS.filter((slot) => slot.kind === "photo");
  const tested = TEMPLATE_VALUES.filter((template) => templateStatus(template) === "TESTED");
  const otherTemplates = TEMPLATE_VALUES.filter((template) => TEMPLATE_SOURCE[template].sourcePdfPage === null);

  const presetSummaries: PresetSummary[] = presets.map((preset) => ({
    id: preset.id,
    name: preset.name,
    baseTemplateName: TEMPLATE_OPTIONS.find((option) => option.value === preset.baseTemplate)?.label ?? preset.baseTemplate,
    createdLabel: DATE.format(preset.createdAt),
    summary: `Navigation ${preset.settings.navStyle}, stats ${preset.settings.showStats ? "on" : "off"}, ${preset.arrangement.hidden.length} of ${preset.arrangement.order.length} sections hidden.`,
  }));

  const query = (next: { show?: Filter; mode?: Mode }) => {
    const search = new URLSearchParams({ show: next.show ?? filter, mode: next.mode ?? mode });
    return `/admin/templates/manager?${search.toString()}`;
  };

  return (
    <Container size="form" className="max-w-6xl">
      <PageHeader
        title="Template manager"
        description={
          <>
            The 45 pages of the reference PDF and what became of each. The live site uses <strong className="font-semibold text-[var(--color-text)]">{liveName}</strong>.
          </>
        }
        breadcrumbs={[{ label: "Templates", href: "/admin/templates" }, { label: "Manager" }]}
        actions={
          <Link
            href="/admin/templates/compare"
            className="inline-flex h-10 items-center gap-2 rounded-[var(--radius-full)] border border-[var(--color-border-strong)] px-4 text-sm font-medium text-[var(--color-text)] transition-colors hover:bg-[var(--color-border)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-link)]"
          >
            <GitCompare className="h-4 w-4" aria-hidden="true" />
            Compare two templates
          </Link>
        }
      />

      <GlassCard className="mb-8 space-y-3">
        <h2 className="font-display text-lg font-semibold text-[var(--color-text)]">Where the pages stand</h2>
        <dl className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
          <div>
            <dt className="text-[var(--color-text-muted)]">Pages built into templates</dt>
            <dd className="font-display text-2xl font-semibold text-[var(--color-text)]">{builtFromPdf.length}</dd>
          </div>
          <div>
            <dt className="text-[var(--color-text-muted)]">Pages not started</dt>
            <dd className="font-display text-2xl font-semibold text-[var(--color-text)]">{notStarted.length}</dd>
          </div>
          <div>
            <dt className="text-[var(--color-text-muted)]">Photographs, not templates</dt>
            <dd className="font-display text-2xl font-semibold text-[var(--color-text)]">{photos.length}</dd>
          </div>
          <div>
            <dt className="text-[var(--color-text-muted)]">Templates with a green test run</dt>
            <dd className="font-display text-2xl font-semibold text-[var(--color-text)]">
              {tested.length} of {TEMPLATE_VALUES.length}
            </dd>
          </div>
        </dl>
        <p className="text-sm text-[var(--color-text-muted)]">
          A template is IMPLEMENTED when it is built and shown on the site. It becomes TESTED only when a recorded test run covers it with no failure. PRODUCTION READY is never shown here: it needs real devices, a real screen reader and a person&apos;s sign-off, which a script cannot give.
        </p>
      </GlassCard>

      <div className="mb-6 flex flex-wrap items-center gap-x-6 gap-y-3">
        <nav aria-label="Filter the pages" className="flex flex-wrap gap-2">
          {FILTERS.map((item) => (
            <Link
              key={item.value}
              href={query({ show: item.value })}
              aria-current={filter === item.value ? "true" : undefined}
              className={cn(
                CHIP,
                filter === item.value
                  ? "border-[var(--color-text)] bg-[var(--color-text)] text-[var(--color-bg)]"
                  : "border-[var(--color-border-strong)] text-[var(--color-text)] hover:bg-[var(--color-border)]",
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <nav aria-label="Thumbnail colour mode" className="flex flex-wrap gap-2">
          {MODES.map((item) => (
            <Link
              key={item.value}
              href={query({ mode: item.value })}
              aria-current={mode === item.value ? "true" : undefined}
              className={cn(
                CHIP,
                mode === item.value
                  ? "border-[var(--color-text)] bg-[var(--color-text)] text-[var(--color-bg)]"
                  : "border-[var(--color-border-strong)] text-[var(--color-text)] hover:bg-[var(--color-border)]",
              )}
            >
              {item.label} thumbnails
            </Link>
          ))}
        </nav>
      </div>

      <section aria-labelledby="slots-heading" className="mb-12">
        <h2 id="slots-heading" className="sr-only">
          Pages of the reference PDF
        </h2>
        {slots.length === 0 ? (
          <p className="text-sm text-[var(--color-text-muted)]">No page matches this filter.</p>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {slots.map((slot) => (
              <TemplateSlotCard key={slot.page} slot={slot} mode={mode} />
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="origin-heading" className="mb-12">
        <h2 id="origin-heading" className="font-display text-xl font-semibold text-[var(--color-text)]">
          Templates that did not come from the PDF
        </h2>
        <p className="mb-4 mt-1 text-sm text-[var(--color-text-muted)]">The original look and the earlier set. They have no page to compare with.</p>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {otherTemplates.map((template) => (
            <TemplateOriginCard key={template} template={template} mode={mode} />
          ))}
        </ul>
      </section>

      <section aria-labelledby="copies-heading" className="mb-12">
        <GlassCard>
          <h2 id="copies-heading" className="font-display text-xl font-semibold text-[var(--color-text)]">
            Saved copies
          </h2>
          <p className="mb-2 mt-1 text-sm text-[var(--color-text-muted)]">A copy remembers a template&apos;s page blocks, layouts and section order under your own name.</p>
          <PresetList presets={presetSummaries} />
        </GlassCard>
      </section>
    </Container>
  );
}
