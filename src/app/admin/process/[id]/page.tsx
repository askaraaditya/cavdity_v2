import { SectionItemEditor } from "@/components/admin/SectionItemEditor";

export default async function EditProcessPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <SectionItemEditor kind="PROCESS" id={id} />;
}
