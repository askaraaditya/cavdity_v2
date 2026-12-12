import { notFound } from "next/navigation";
import Link from "next/link";
import { TEMPLATE_OPTIONS } from "@/lib/appearance";
import { EXTRA_LAYOUT_LABELS, LAYOUT_LABELS, TEMPLATE_EXTRA_LAYOUTS, TEMPLATE_LAYOUTS } from "@/lib/section-layouts";
import { ITEM_SECTION_IDS, SECTION_ADMIN_HREF, SECTION_LABELS, isItemSection, resolveArrangement, supportedSections } from "@/lib/sections";
import { slotsOf, templateStatus, TEMPLATE_SOURCE } from "@/lib/template-registry";
import { getDesignSystem } from "@/lib/template-design";
import { templateIdSchema } from "@/lib/template-presets";
import { getSavedAppearance } from "@/lib/queries/appearance";
import { countItems, getPublishedSectionItems, getStoredSectionConfig } from "@/lib/queries/sections";
import { Container } from "@/components/ui/Container";
import { GlassCard } from "@/components/ui/GlassCard";
import { PageHeader } from "@/components/admin/PageHeader";
import { BuildStatusBadge } from "@/components/admin/manager/BuildStatusBadge";
import { ApplyTemplateForm } from "@/components/admin/manager/ApplyTemplateForm";
import { DuplicateTemplateForm } from "@/components/admin/manager/DuplicateTemplateForm";
import { PreviewPanel, type PreviewPartOption } from "@/components/admin/manager/PreviewPanel";
import { SectionArrangementEditor } from "@/components/admin/manager/SectionArrangementEditor";
import { DesignInspector } from "@/components/admin/manager/DesignInspector";
import { TestRecord } from "@/components/admin/manager/TestRecord";

export const dynamic = "force-dynamic";

function Block({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="mb-8">
      <GlassCard className="min-w-0 space-y-4">
        <h2 id={id} className="font-display text-xl font-semibold text-[var(--color-text)]">
          {title}
        </h2>
        {children}
      </GlassCard>
    </section>
  );
}

export default async function TemplateDetailPage({ params }: { params: Promise<{ template: string }> }) {
  const { template: raw } = await params;
  const parsed = templateIdSchema.safeParse(raw);
  if (!parsed.success) notFound();
  const template = parsed.data;

  const [saved, groups, stored] = await Promise.all([getSavedAppearance(), getPublishedSectionItems(), getStoredSectionConfig()]);

  const name = TEMPLATE_OPTIONS.find((option) => option.value === template)?.label ?? template;
  const description = TEMPLATE_OPTIONS.find((option) => option.value === template)?.description ?? "";
  const source = TEMPLATE_SOURCE[template];
  const status = templateStatus(template);
  const slots = slotsOf(template);
  const design = getDesignSystem(template);

  const arrangement = resolveArrangement(template, stored);
  const counts = countItems(groups);
  const supported = supportedSections(template);
  const empty = ITEM_SECTION_IDS.filter((id) => supported.includes(id) && counts[id] === 0);

  const layouts = TEMPLATE_LAYOUTS[template];
  const extra = TEMPLATE_EXTRA_LAYOUTS[template];

  const parts: PreviewPartOption[] = [
    { value: "page", label: "Whole page" },
    { value: "hero", label: "Hero" },
    ...supported.map((id) => ({ value: id, label: SECTION_LABELS[id] })),
    { value: "contact", label: "Contact" },
    { value: "footer", label: "Footer" },
  ];

  return (
    <Container size="form" className="max-w-6xl">
      <PageHeader
        title={name}
        description={
          <>
            {description} {source.origin}
            {slots.length > 0 ? `: ${slots.map((slot) => slot.shows).join("; ")}.` : "."}
          </>
        }
        breadcrumbs={[{ label: "Templates", href: "/admin/templates" }, { label: "Manager", href: "/admin/templates/manager" }, { label: name }]}
        actions={
          <div className="flex flex-wrap items-center gap-3">
            <BuildStatusBadge status={status} />
            {saved.template === template && <span className="text-sm font-medium text-success">Live on the site</span>}
          </div>
        }
      />

      <Block id="apply-heading" title="Use this template">
        <p className="text-sm text-[var(--color-text-muted)]">
          Applying changes what every visitor sees, including pages they already have open. Your content stays exactly as it is.
        </p>
        <ApplyTemplateForm template={template} name={name} live={saved.template === template} />
      </Block>

      <Block id="preview-heading" title="Preview">
        <p className="text-sm text-[var(--color-text-muted)]">
          The real page drawn in this template with your own content. Nothing here is saved, and only you can open it.
        </p>
        <PreviewPanel template={template} parts={parts} label={name} />
      </Block>

      <Block id="arrange-heading" title="Section order">
        <p className="text-sm text-[var(--color-text-muted)]">
          Order and visibility of the sections for {name} only. Other templates keep their own arrangement. The content of each section is edited on its own page.
        </p>
        <SectionArrangementEditor
          template={template}
          order={arrangement.order}
          hidden={arrangement.hidden}
          empty={empty}
        />
        {empty.length > 0 && (
          <p className="text-xs text-[var(--color-text-subtle)]">
            {empty.map((id) => SECTION_LABELS[id]).join(", ")} {empty.length === 1 ? "has" : "have"} no published item yet, so the page leaves {empty.length === 1 ? "it" : "them"} out.
          </p>
        )}
      </Block>

      <Block id="structure-heading" title="How this template is built">
        <dl className="grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-[var(--color-text-muted)]">About</dt>
            <dd className="text-[var(--color-text)]">{LAYOUT_LABELS.about[layouts.about]}</dd>
          </div>
          <div>
            <dt className="text-[var(--color-text-muted)]">Experience</dt>
            <dd className="text-[var(--color-text)]">{LAYOUT_LABELS.experience[layouts.experience]}</dd>
          </div>
          <div>
            <dt className="text-[var(--color-text-muted)]">Contact</dt>
            <dd className="text-[var(--color-text)]">{LAYOUT_LABELS.contact[layouts.contact]}</dd>
          </div>
          <div>
            <dt className="text-[var(--color-text-muted)]">Footer</dt>
            <dd className="text-[var(--color-text)]">{LAYOUT_LABELS.footer[layouts.footer]}</dd>
          </div>
          {extra &&
            ITEM_SECTION_IDS.map((id) => (
              <div key={id}>
                <dt className="text-[var(--color-text-muted)]">{SECTION_LABELS[id]}</dt>
                <dd className="text-[var(--color-text)]">{EXTRA_LAYOUT_LABELS[id][extra[id] as keyof (typeof EXTRA_LAYOUT_LABELS)[typeof id]]}</dd>
              </div>
            ))}
        </dl>
        <p className="text-sm text-[var(--color-text-muted)]">
          Content for these sections:{" "}
          {supported
            .filter((id) => id !== "gallery")
            .map((id, index, list) => (
              <span key={id}>
                <Link href={SECTION_ADMIN_HREF[id]} className="font-medium text-[var(--color-link)] underline-offset-2 hover:underline">
                  {SECTION_LABELS[id]}
                </Link>
                {isItemSection(id) ? ` (${counts[id]} published)` : ""}
                {index < list.length - 1 ? ", " : "."}
              </span>
            ))}
        </p>
      </Block>

      <Block id="inspector-title" title="Design inspector">
        <DesignInspector design={design} />
      </Block>

      <Block id="tests-heading" title="Test record">
        <TestRecord template={template} />
      </Block>

      <Block id="copy-heading" title="Duplicate this setup">
        <DuplicateTemplateForm template={template} name={name} />
      </Block>

      <p className="mb-8 text-sm text-[var(--color-text-muted)]">
        <Link href="/admin/templates/compare" className="font-medium text-[var(--color-link)] underline-offset-2 hover:underline">
          Compare {name} with another template
        </Link>
      </p>
    </Container>
  );
}
