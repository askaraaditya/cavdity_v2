import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { testimonials } from "@/db/schema";
import { Container } from "@/components/ui/Container";
import { TestimonialForm } from "@/components/admin/TestimonialForm";
import { PageHeader } from "@/components/admin/PageHeader";

export default async function EditTestimonialPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const rows = await db.select().from(testimonials).where(eq(testimonials.id, id)).limit(1);
  const testimonial = rows[0];

  if (!testimonial) {
    notFound();
  }

  return (
    <Container size="form">
      <PageHeader
        title="Edit testimonial"
        description={testimonial.authorName}
        breadcrumbs={[{ label: "Testimonials", href: "/admin/testimonials" }, { label: testimonial.authorName }]}
      />
      <TestimonialForm testimonial={testimonial} />
    </Container>
  );
}
