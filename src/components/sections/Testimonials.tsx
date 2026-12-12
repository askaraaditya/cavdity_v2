import { getPublishedTestimonials } from "@/lib/queries/testimonials";
import { getSiteCopy } from "@/lib/queries/copy";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Reveal } from "@/components/ui/Reveal";
import { Container } from "@/components/ui/Container";
import { TestimonialCard } from "@/components/TestimonialCard";
import type { TestimonialsLayout } from "@/lib/appearance";
import { TestimonialsStatement } from "@/components/sections/layouts/SkillsTestimonialsLayouts";

interface TestimonialsProps {
  /** Chosen by the admin on the Templates page. */
  layout?: TestimonialsLayout;
}

export async function Testimonials({ layout = "grid" }: TestimonialsProps) {
  const [published, { testimonials: copy }] = await Promise.all([getPublishedTestimonials(), getSiteCopy()]);
  // Wall: featured quotes first and larger; everything else keeps the admin's order.
  const items =
    layout === "wall" || layout === "statement"
      ? [
          ...published.filter((item) => item.featured),
          ...published.filter((item) => !item.featured),
        ]
      : published;

  if (items.length === 0) {
    // No decorative empty state for visitors — if there's nothing
    // published yet, the section simply doesn't render, rather than
    // showing a hollow "no testimonials yet" placeholder on a public page.
    return null;
  }

  return (
    <section id="testimonials" className="px-6 py-24 sm:px-8 lg:px-12">
      <Container>
        <Reveal>
          <SectionHeading
            eyebrow={copy.eyebrow}
            title={copy.title}
            highlight={copy.highlight}
            description={copy.description}
          />
        </Reveal>

        {layout === "statement" && <TestimonialsStatement items={items} />}

        {layout === "wall" && (
          <div className="mt-12 columns-1 gap-6 sm:columns-2 lg:columns-3">
            {items.map((testimonial, index) => (
              <Reveal
                key={testimonial.id}
                delay={index * 0.04}
                className="mb-6 break-inside-avoid"
              >
                <TestimonialCard
                  testimonial={testimonial}
                  emphasis={testimonial.featured}
                />
              </Reveal>
            ))}
          </div>
        )}

        {layout === "grid" && (
          <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((testimonial, index) => (
              <Reveal key={testimonial.id} delay={index * 0.05}>
                <TestimonialCard testimonial={testimonial} />
              </Reveal>
            ))}
          </div>
        )}
      </Container>
    </section>
  );
}
