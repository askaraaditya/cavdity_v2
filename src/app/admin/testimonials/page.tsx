import Link from "next/link";
import { Plus, Quote } from "lucide-react";
import { desc } from "drizzle-orm";
import { db } from "@/db/client";
import { testimonials } from "@/db/schema";
import { auth } from "@/auth";
import { GlassCard } from "@/components/ui/GlassCard";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { StarRating } from "@/components/ui/StarRating";
import { InlineDeleteButton } from "@/components/admin/InlineDeleteButton";
import { FilterableList, type FilterableItem } from "@/components/admin/FilterableList";
import { PageHeader } from "@/components/admin/PageHeader";
import { EmptyState } from "@/components/admin/EmptyState";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { deleteTestimonial } from "@/lib/actions/testimonials";

export const dynamic = "force-dynamic";

function initials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

export default async function AdminTestimonialsPage() {
  const session = await auth();
  const canDelete = session?.user?.role === "SUPER_ADMIN";
  const allTestimonials = await db.select().from(testimonials).orderBy(desc(testimonials.updatedAt));

  const newTestimonialButton = (
    <Button href="/admin/testimonials/new" size="sm" className="w-fit">
      <Plus className="h-4 w-4" aria-hidden="true" />
      New testimonial
    </Button>
  );

  const items: FilterableItem[] = allTestimonials.map((testimonial) => ({
    id: testimonial.id,
    searchText: [testimonial.authorName, testimonial.authorRole, testimonial.quote].join(" "),
    sortKey: testimonial.authorName,
    status: testimonial.status,
    node: (
      <GlassCard className="flex flex-col">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            {testimonial.authorPhotoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- remote Cloudinary URL
              <img
                src={testimonial.authorPhotoUrl}
                alt={testimonial.authorName}
                className="h-10 w-10 shrink-0 rounded-full object-cover"
              />
            ) : (
              <div
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary to-accent text-xs font-semibold text-on-primary"
                aria-hidden="true"
              >
                {initials(testimonial.authorName)}
              </div>
            )}
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-[var(--color-text)]">{testimonial.authorName}</p>
              <p className="truncate text-xs text-[var(--color-text-subtle)]">{testimonial.authorRole}</p>
            </div>
          </div>
          <StatusBadge status={testimonial.status} />
        </div>

        <p className="mt-4 line-clamp-3 flex-1 text-sm text-[var(--color-text-muted)]">
          &ldquo;{testimonial.quote}&rdquo;
        </p>

        <div className="mt-4 flex items-center justify-between border-t border-[var(--color-border)] pt-3">
          <StarRating value={testimonial.rating} readOnly size="sm" />
          <div className="flex items-center gap-3">
            <Link href={`/admin/testimonials/${testimonial.id}`} className="text-sm font-medium text-link hover:underline">
              Edit
            </Link>
            {canDelete && (
              <InlineDeleteButton
                action={deleteTestimonial}
                id={testimonial.id}
                label={testimonial.authorName}
                showLabel={false}
                className="text-[var(--color-text-muted)] hover:text-danger"
              />
            )}
          </div>
        </div>
      </GlassCard>
    ),
  }));

  return (
    <Container size="form">
      <PageHeader
        title="Testimonials"
        description={`${allTestimonials.length} testimonial${allTestimonials.length === 1 ? "" : "s"} total.`}
        breadcrumbs={[{ label: "Testimonials" }]}
        actions={newTestimonialButton}
      />

      {allTestimonials.length === 0 ? (
        <EmptyState
          icon={Quote}
          title="No testimonials yet"
          description="Add what clients said about working with you. Published ones appear before the contact form."
          action={newTestimonialButton}
        />
      ) : (
        <FilterableList
          items={items}
          noun="testimonial"
          layout="grid"
          searchLabel="Search testimonials"
          searchPlaceholder="Search by name, role or quote"
        />
      )}
    </Container>
  );
}
