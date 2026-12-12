import { auth } from "@/auth";
import { Container } from "@/components/ui/Container";
import { ContentForm } from "@/components/admin/ContentForm";
import { PageHeader } from "@/components/admin/PageHeader";
import { rawCopyValues } from "@/lib/copy/build";
import { getCopyOverrides } from "@/lib/queries/copy";

export const dynamic = "force-dynamic";

export default async function AdminContentPage() {
  const [session, overrides] = await Promise.all([auth(), getCopyOverrides()]);

  return (
    <Container>
      <PageHeader
        title="Content"
        description="Every word on the public site: taglines, descriptions, headings, buttons, labels, footer and search-engine text. Save, and the site changes at once."
        breadcrumbs={[{ label: "Content" }]}
      />
      <ContentForm initialValues={rawCopyValues(overrides)} canResetAll={session?.user?.role === "SUPER_ADMIN"} />
    </Container>
  );
}
