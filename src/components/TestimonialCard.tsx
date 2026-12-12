import { Quote } from "lucide-react";
import type { Testimonial } from "@/db/schema";
import { GlassCard } from "@/components/ui/GlassCard";
import { StarRating } from "@/components/ui/StarRating";
import { cn } from "@/lib/utils";

function initials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

interface TestimonialCardProps {
  testimonial: Testimonial;
  /** Larger quote for the testimonials the admin marked as featured (wall layout). */
  emphasis?: boolean;
}

export function TestimonialCard({ testimonial, emphasis = false }: TestimonialCardProps) {
  return (
    <GlassCard as="article" interactive className="flex h-full flex-col">
      <Quote className="h-8 w-8 text-link/30" aria-hidden="true" />

      <p
        className={cn(
          "mt-3 flex-1 leading-relaxed text-[var(--color-text)]",
          emphasis ? "font-display text-xl font-medium sm:text-2xl" : "text-[15px]",
        )}
      >
        &ldquo;{testimonial.quote}&rdquo;
      </p>

      <div className="mt-6 flex items-center gap-3 border-t border-[var(--color-border)] pt-4">
        {testimonial.authorPhotoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- remote Cloudinary URL
          <img
            src={testimonial.authorPhotoUrl}
            alt={testimonial.authorName}
            className="h-11 w-11 shrink-0 rounded-full object-cover"
          />
        ) : (
          <div
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary to-accent text-sm font-semibold text-on-primary"
            aria-hidden="true"
          >
            {initials(testimonial.authorName)}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-[var(--color-text)]">{testimonial.authorName}</p>
          <p className="truncate text-xs text-[var(--color-text-subtle)]">
            {testimonial.authorRole}
            {testimonial.authorCompany ? ` · ${testimonial.authorCompany}` : ""}
          </p>
        </div>
        <StarRating value={testimonial.rating} readOnly size="sm" />
      </div>
    </GlassCard>
  );
}
