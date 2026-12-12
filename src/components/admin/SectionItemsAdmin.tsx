import Link from "next/link";
import { Plus, Sparkles } from "lucide-react";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { sectionItems } from "@/db/schema";
import { auth } from "@/auth";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { GlassCard } from "@/components/ui/GlassCard";
import { EmptyState } from "@/components/admin/EmptyState";
import { InlineDeleteButton } from "@/components/admin/InlineDeleteButton";
import { PageHeader } from "@/components/admin/PageHeader";
import { SectionItemControls } from "@/components/admin/SectionItemControls";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { deleteSectionItem } from "@/lib/actions/sections";
import { SECTION_ADMIN, type SectionKindName } from "@/lib/section-admin";

/**
 * The list page of one optional section (Services, Pricing, Process, FAQ).
 * Items are in the order visitors read them, and the order is changed with
 * the move buttons, not by sorting, so the screen always matches the site.
 */
export async function SectionItemsAdmin({ kind }: { kind: SectionKindName }) {
  const config = SECTION_ADMIN[kind];
  const session = await auth();
  const canDelete = session?.user?.role === "SUPER_ADMIN";
  const rows = await db
    .select()
    .from(sectionItems)
    .where(eq(sectionItems.kind, kind))
    .orderBy(asc(sectionItems.sortOrder), asc(sectionItems.createdAt));

  const publishedCount = rows.filter((row) => row.status === "PUBLISHED").length;
  const newButton = (
    <Button href={`/admin/${config.path}/new`} size="sm" className="w-fit">
      <Plus className="h-4 w-4" aria-hidden="true" />
      New {config.singular}
    </Button>
  );

  return (
    <Container size="form">
      <PageHeader
        title={config.plural}
        description={`${config.intro} ${rows.length} in total, ${publishedCount} published.`}
        breadcrumbs={[{ label: config.plural }]}
        actions={newButton}
      />

      {rows.length === 0 ? (
        <EmptyState icon={Sparkles} title={config.emptyTitle} description={config.emptyDescription} action={newButton} />
      ) : (
        <ol className="space-y-3" aria-label={config.plural}>
          {rows.map((row, index) => (
            <li key={row.id}>
              <GlassCard className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-start gap-4">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--color-border)] text-xs font-semibold tabular-nums text-[var(--color-text-muted)]" aria-hidden="true">
                    {index + 1}
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link href={`/admin/${config.path}/${row.id}`} className="font-medium text-[var(--color-text)] [overflow-wrap:anywhere] hover:underline">
                        {row.title}
                      </Link>
                      <StatusBadge status={row.status} />
                      {row.highlighted && config.highlight && (
                        <span className="rounded-[var(--radius-full)] bg-primary/10 px-2 py-0.5 text-xs font-medium text-link">{config.highlight.label}</span>
                      )}
                    </div>
                    {row.meta && <p className="mt-0.5 text-sm text-[var(--color-text-muted)]">{row.meta}</p>}
                    {row.body && <p className="mt-1 line-clamp-2 text-sm text-[var(--color-text-subtle)]">{row.body}</p>}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 sm:shrink-0">
                  <SectionItemControls id={row.id} title={row.title} published={row.status === "PUBLISHED"} isFirst={index === 0} isLast={index === rows.length - 1} />
                  <Link href={`/admin/${config.path}/${row.id}`} className="text-sm font-medium text-link hover:underline">
                    Edit
                  </Link>
                  {canDelete && (
                    <InlineDeleteButton action={deleteSectionItem} id={row.id} label={row.title} showLabel={false} className="text-[var(--color-text-muted)] hover:text-danger" />
                  )}
                </div>
              </GlassCard>
            </li>
          ))}
        </ol>
      )}
    </Container>
  );
}
