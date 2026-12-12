import { Container } from "@/components/ui/Container";
import { TemplatesForm } from "@/components/admin/TemplatesForm";
import { TemplateComposition } from "@/components/admin/TemplateComposition";
import { PageHeader } from "@/components/admin/PageHeader";
import { getResolvedAppearance, getSavedAppearance } from "@/lib/queries/appearance";

export const dynamic = "force-dynamic";

export default async function AdminTemplatesPage() {
  const [saved, resolved] = await Promise.all([getSavedAppearance(), getResolvedAppearance()]);

  return (
    <Container size="form" className="max-w-6xl">
      <PageHeader
        title="Templates"
        description="Pick a complete website design and the extra sections it shows. Saving changes the public site for every visitor, including pages they already have open."
        breadcrumbs={[{ label: "Templates" }]}
      />
      <TemplatesForm initial={resolved.appearance} saved={saved} resumedPreview={resolved.previewing} />
      <TemplateComposition />
    </Container>
  );
}
