import Link from "next/link";
import { Briefcase, GraduationCap, Plus } from "lucide-react";
import { auth } from "@/auth";
import type { TimelineEntryRow } from "@/db/schema";
import { Container } from "@/components/ui/Container";
import { Button } from "@/components/ui/Button";
import { GlassCard } from "@/components/ui/GlassCard";
import { EmptyState } from "@/components/admin/EmptyState";
import { InlineDeleteButton } from "@/components/admin/InlineDeleteButton";
import { PageHeader } from "@/components/admin/PageHeader";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { deleteTimelineEntry } from "@/lib/actions/timeline";
import { getAllTimelineEntries } from "@/lib/queries/timeline";

export const dynamic = "force-dynamic";

function EntryCard({ entry, canDelete }: { entry: TimelineEntryRow; canDelete: boolean }) {
  return (
    <GlassCard as="li" className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-medium text-[var(--color-text)] [overflow-wrap:anywhere]">{entry.title}</p>
          <p className="text-sm text-[var(--color-text-subtle)] [overflow-wrap:anywhere]">
            {entry.organization} · {entry.period}
          </p>
        </div>
        <StatusBadge status={entry.status} />
      </div>
      {entry.description && <p className="line-clamp-2 text-sm text-[var(--color-text-muted)]">{entry.description}</p>}
      <div className="flex items-center justify-between border-t border-[var(--color-border)] pt-3">
        <p className="text-xs text-[var(--color-text-subtle)]">
          {entry.highlights.length} {entry.highlights.length === 1 ? "highlight" : "highlights"} · order {entry.sortOrder}
        </p>
        <div className="flex items-center gap-3">
          <Link href={`/admin/experience/${entry.id}`} className="text-sm font-medium text-link hover:underline">
            Edit
          </Link>
          {canDelete && (
            <InlineDeleteButton
              action={deleteTimelineEntry}
              id={entry.id}
              label={entry.title}
              showLabel={false}
              className="text-[var(--color-text-muted)] hover:text-danger"
            />
          )}
        </div>
      </div>
    </GlassCard>
  );
}

export default async function AdminExperiencePage() {
  const [session, entries] = await Promise.all([auth(), getAllTimelineEntries()]);
  const canDelete = session?.user?.role === "SUPER_ADMIN";

  const sections = [
    { kind: "EXPERIENCE" as const, title: "Experience", icon: Briefcase, items: entries.filter((entry) => entry.kind === "EXPERIENCE") },
    { kind: "EDUCATION" as const, title: "Education", icon: GraduationCap, items: entries.filter((entry) => entry.kind === "EDUCATION") },
  ];

  return (
    <Container size="form">
      <PageHeader
        title="Experience"
        description="Jobs and studies shown in the Experience section. The section's heading and column titles are on the Content page."
        breadcrumbs={[{ label: "Experience" }]}
        actions={
          <Button href="/admin/experience/new" size="sm" className="w-fit">
            <Plus className="h-4 w-4" aria-hidden="true" />
            New entry
          </Button>
        }
      />

      <div className="space-y-10">
        {sections.map((section) => (
          <section key={section.kind} aria-labelledby={`${section.kind}-title`}>
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 id={`${section.kind}-title`} className="flex items-center gap-2 font-display text-lg font-semibold">
                <section.icon className="h-5 w-5 text-link" aria-hidden="true" />
                {section.title}
                <span className="text-sm font-normal text-[var(--color-text-subtle)]">({section.items.length})</span>
              </h2>
              <Link href={`/admin/experience/new?kind=${section.kind}`} className="text-sm font-medium text-link hover:underline">
                Add {section.title.toLowerCase()}
              </Link>
            </div>
            {section.items.length === 0 ? (
              <EmptyState
                icon={section.icon}
                title={`No ${section.title.toLowerCase()} yet`}
                description="Published entries appear in the Experience section of the site. Until one is published, that column is left out."
                action={
                  <Button href={`/admin/experience/new?kind=${section.kind}`} size="sm">
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Add {section.title.toLowerCase()}
                  </Button>
                }
              />
            ) : (
              <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {section.items.map((entry) => (
                  <EntryCard key={entry.id} entry={entry} canDelete={canDelete} />
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>
    </Container>
  );
}
