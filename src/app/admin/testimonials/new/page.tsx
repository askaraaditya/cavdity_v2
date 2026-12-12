import { Container } from "@/components/ui/Container";
import { TestimonialForm } from "@/components/admin/TestimonialForm";
import { PageHeader } from "@/components/admin/PageHeader";

export default function NewTestimonialPage() {
  return (
    <Container size="form">
      <PageHeader
        title="New testimonial"
        description="This will appear in the Testimonials section once its status is set to Published."
        breadcrumbs={[{ label: "Testimonials", href: "/admin/testimonials" }, { label: "New testimonial" }]}
      />
      <TestimonialForm />
    </Container>
  );
}
