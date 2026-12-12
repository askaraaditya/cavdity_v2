import { cache } from "react";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { testimonials, type Testimonial } from "@/db/schema";

export const getPublishedTestimonials = cache(async (): Promise<Testimonial[]> => {
  return db
    .select()
    .from(testimonials)
    .where(eq(testimonials.status, "PUBLISHED"))
    .orderBy(asc(testimonials.sortOrder));
});
