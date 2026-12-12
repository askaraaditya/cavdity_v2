import { Container } from "@/components/ui/Container";
import { ProfileForm } from "@/components/admin/ProfileForm";
import { PageHeader } from "@/components/admin/PageHeader";
import { getProfileRow } from "@/lib/queries/profile";
import { siteConfig } from "@/lib/site-config";

export const dynamic = "force-dynamic";

export default async function AdminProfilePage() {
  const row = await getProfileRow();

  return (
    <Container size="form">
      <PageHeader
        title="Profile"
        description="Your photo, name, role and tagline as shown in the homepage hero."
        breadcrumbs={[{ label: "Profile" }]}
      />
      <ProfileForm
        profile={row}
        defaults={{ name: siteConfig.name, role: siteConfig.role, tagline: siteConfig.tagline }}
      />
    </Container>
  );
}
