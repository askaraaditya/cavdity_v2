export const dynamic = "force-dynamic";

import { BrandMark } from "@/components/icons/BrandMark";
import { Icon } from "@/components/icons/Icon";
import { NAMED_ICONS } from "@/components/icons/NamedIcons";
import { BRANDS, GLYPH_CATEGORIES, GLYPH_CATEGORY_LABELS, GLYPH_NAMES, glyphCategory, glyphLabel, type BrandName } from "@/components/icons/registry";
import { GlassCard } from "@/components/ui/GlassCard";
import { PageHeader } from "@/components/admin/PageHeader";

const BRAND_NAMES = Object.keys(BRANDS) as BrandName[];

/** The icons that ship with the site, for reference. Choosing one for a skill is done on the skill's own form. */
export default function IconLibraryPage() {
  return (
    <div className="max-w-5xl space-y-5">
      <PageHeader
        title="Built-in icon library"
        description={`${GLYPH_NAMES.length} line icons, ${BRAND_NAMES.length} technology logos and ${NAMED_ICONS.length} ready-made components. They follow the active template and both colour modes.`}
        breadcrumbs={[{ label: "Assets", href: "/admin/assets" }, { label: "Library" }]}
      />

      <GlassCard className="space-y-4">
        <h2 className="font-display text-lg font-semibold">Ready-made components</h2>
        <p className="text-sm text-[var(--color-text-muted)]">Named for the job, for use in code. Each takes the same size, label and className props.</p>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {NAMED_ICONS.map(({ name, glyph, Component }) => (
            <li key={name} className="flex items-center gap-3 rounded-[var(--radius-md)] border border-[var(--color-border)] p-3">
              <span className="text-[var(--color-primary)]">
                <Component size="lg" />
              </span>
              <span className="min-w-0">
                <code className="block text-sm font-medium [overflow-wrap:anywhere]">{name}</code>
                <span className="text-xs text-[var(--color-text-subtle)]">Built-in icon: {glyph}</span>
              </span>
            </li>
          ))}
        </ul>
      </GlassCard>

      {GLYPH_CATEGORIES.map((category) => {
        const names = GLYPH_NAMES.filter((name) => glyphCategory(name) === category);
        return (
          <GlassCard key={category} className="space-y-4">
            <h2 className="font-display text-lg font-semibold">{GLYPH_CATEGORY_LABELS[category]}</h2>
            <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8" data-library="glyphs">
              {names.map((name) => (
                <li key={name} className="flex flex-col items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--color-border)] p-2 text-center">
                  <span className="text-[var(--color-primary)]">
                    <Icon name={name} size="nav" />
                  </span>
                  <span className="w-full truncate text-[10px] text-[var(--color-text-muted)]" title={name}>
                    {glyphLabel(name)}
                  </span>
                </li>
              ))}
            </ul>
          </GlassCard>
        );
      })}

      <GlassCard className="space-y-4">
        <h2 className="font-display text-lg font-semibold">Technology logos</h2>
        <p className="text-sm text-[var(--color-text-muted)]">
          From Simple Icons (CC0). The names and logos belong to their owners and are shown only to identify the technology. They are drawn in the text colour of the active template.
        </p>
        <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8" data-library="brands">
          {BRAND_NAMES.map((name) => (
            <li key={name} className="flex flex-col items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--color-border)] p-2 text-center">
              <span className="text-[var(--color-primary)]">
                <BrandMark name={name} size="nav" />
              </span>
              <span className="w-full truncate text-[10px] text-[var(--color-text-muted)]" title={BRANDS[name].title}>
                {BRANDS[name].title}
              </span>
            </li>
          ))}
        </ul>
      </GlassCard>
    </div>
  );
}
