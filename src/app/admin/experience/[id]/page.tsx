import { notFound } from "next/navigation";
import { z } from "zod";
import { Container } from "@/components/ui/Container";
import { TimelineForm } from "@/components/admin/TimelineForm";
import { PageHeader } from "@/components/admin/PageHeader";
import { getTimelineEntry } from "@/lib/queries/timeline";

export const dynamic = "force-dynamic";

export default async function EditTimelineEntryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  // A malformed id is a missing page, not a database error.
  if (!z.uuid().safeParse(id).success) notFound();

  const entry = await getTimelineEntry(id);
  if (!entry) notFound();

  return (
    <Container size="form">
      <PageHeader
        title="Edit entry"
        description={`${entry.title} · ${entry.organization}`}
        breadcrumbs={[{ label: "Experience", href: "/admin/experience" }, { label: entry.title }]}
      />
      <TimelineForm entry={entry} />
    </Container>
  );
}
