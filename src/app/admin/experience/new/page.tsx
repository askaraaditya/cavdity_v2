import { Container } from "@/components/ui/Container";
import { TimelineForm } from "@/components/admin/TimelineForm";
import { PageHeader } from "@/components/admin/PageHeader";

export default async function NewTimelineEntryPage({ searchParams }: { searchParams: Promise<{ kind?: string }> }) {
  const { kind } = await searchParams;

  return (
    <Container size="form">
      <PageHeader
        title="New entry"
        description="It appears in the Experience section once its status is set to Published."
        breadcrumbs={[{ label: "Experience", href: "/admin/experience" }, { label: "New entry" }]}
      />
      <TimelineForm initialKind={kind === "EDUCATION" ? "EDUCATION" : "EXPERIENCE"} />
    </Container>
  );
}
