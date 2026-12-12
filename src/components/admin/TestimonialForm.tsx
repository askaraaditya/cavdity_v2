"use client";

import * as React from "react";
import { useActionState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { GlassCard } from "@/components/ui/GlassCard";
import { StarRating } from "@/components/ui/StarRating";
import { ImageUploadField } from "@/components/admin/ImageUploadField";
import { createTestimonial, updateTestimonial, type TestimonialFormState } from "@/lib/actions/testimonials";
import type { Testimonial } from "@/db/schema";

const initialState: TestimonialFormState = {};

export function TestimonialForm({ testimonial }: { testimonial?: Testimonial }) {
  const router = useRouter();
  const isEditing = !!testimonial;
  const action = isEditing ? updateTestimonial.bind(null, testimonial.id) : createTestimonial;
  const [state, formAction, pending] = useActionState(action, initialState);
  const [rating, setRating] = React.useState(testimonial?.rating ?? 5);

  React.useEffect(() => {
    if (state.success) {
      router.push("/admin/testimonials");
      router.refresh();
    }
  }, [state.success, router]);

  return (
    <form action={formAction} className="space-y-5">
      <GlassCard className="space-y-5">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="authorName" className="mb-2 block text-sm font-medium text-[var(--color-text)]">
              Author name
            </label>
            <input
              id="authorName"
              name="authorName"
              type="text"
              required
              defaultValue={testimonial?.authorName}
              aria-invalid={!!state.fieldErrors?.authorName}
              className={`w-full rounded-[var(--radius-md)] border bg-[var(--color-bg-elevated)] px-4 py-3 text-sm text-[var(--color-text)] focus:border-primary ${
                state.fieldErrors?.authorName ? "border-danger" : "border-[var(--color-border)]"
              }`}
            />
            {state.fieldErrors?.authorName && <p className="mt-1.5 text-sm text-danger">{state.fieldErrors.authorName}</p>}
          </div>
          <div>
            <label htmlFor="authorRole" className="mb-2 block text-sm font-medium text-[var(--color-text)]">
              Role
            </label>
            <input
              id="authorRole"
              name="authorRole"
              type="text"
              required
              placeholder="e.g. Product Manager"
              defaultValue={testimonial?.authorRole}
              aria-invalid={!!state.fieldErrors?.authorRole}
              className={`w-full rounded-[var(--radius-md)] border bg-[var(--color-bg-elevated)] px-4 py-3 text-sm text-[var(--color-text)] focus:border-primary ${
                state.fieldErrors?.authorRole ? "border-danger" : "border-[var(--color-border)]"
              }`}
            />
            {state.fieldErrors?.authorRole && <p className="mt-1.5 text-sm text-danger">{state.fieldErrors.authorRole}</p>}
          </div>
        </div>

        <div>
          <label htmlFor="authorCompany" className="mb-2 block text-sm font-medium text-[var(--color-text)]">
            Company <span className="font-normal text-[var(--color-text-subtle)]">(optional)</span>
          </label>
          <input
            id="authorCompany"
            name="authorCompany"
            type="text"
            defaultValue={testimonial?.authorCompany ?? ""}
            className="w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-4 py-3 text-sm text-[var(--color-text)] focus:border-primary"
          />
        </div>

        <ImageUploadField name="authorPhotoUrl" label="Photo (optional)" defaultValue={testimonial?.authorPhotoUrl} />
        {state.fieldErrors?.authorPhotoUrl && <p className="text-sm text-danger">{state.fieldErrors.authorPhotoUrl}</p>}


        <div>
          <label htmlFor="quote" className="mb-2 block text-sm font-medium text-[var(--color-text)]">
            Quote
          </label>
          <textarea
            id="quote"
            name="quote"
            required
            rows={4}
            defaultValue={testimonial?.quote}
            aria-invalid={!!state.fieldErrors?.quote}
            className={`w-full resize-none rounded-[var(--radius-md)] border bg-[var(--color-bg-elevated)] px-4 py-3 text-sm text-[var(--color-text)] focus:border-primary ${
              state.fieldErrors?.quote ? "border-danger" : "border-[var(--color-border)]"
            }`}
          />
          {state.fieldErrors?.quote && <p className="mt-1.5 text-sm text-danger">{state.fieldErrors.quote}</p>}
        </div>

        <div>
          <span className="mb-2 block text-sm font-medium text-[var(--color-text)]">Rating</span>
          <StarRating value={rating} onChange={setRating} name="rating" />
        </div>

        <div className="flex flex-wrap items-center gap-6">
          <label className="flex items-center gap-2 text-sm font-medium text-[var(--color-text)]">
            <input
              type="checkbox"
              name="featured"
              defaultChecked={testimonial?.featured}
              className="h-4 w-4 rounded border-[var(--color-border)] accent-primary"
            />
            Featured
          </label>

          <select
            name="status"
            defaultValue={testimonial?.status ?? "DRAFT"}
            aria-label="Status"
            className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-3 py-2 text-sm text-[var(--color-text)]"
          >
            <option value="DRAFT">Draft</option>
            <option value="PUBLISHED">Published</option>
          </select>
        </div>

        {state.error && (
          <p role="alert" className="flex items-center gap-2 text-sm text-danger">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            {state.error}
          </p>
        )}
      </GlassCard>

      <div className="flex items-center gap-3">
        <Button type="submit" loading={pending}>
          {isEditing ? "Save changes" : "Create testimonial"}
        </Button>
        <Button href="/admin/testimonials" variant="secondary">
          Cancel
        </Button>
      </div>
    </form>
  );
}
