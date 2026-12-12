import type { SkillCategoryWithSkills } from "@/lib/queries/skills";
import type { Testimonial } from "@/db/schema";
import { fill } from "@/lib/copy/format";
import { Reveal } from "@/components/ui/Reveal";
import { IconSlot } from "@/components/icons/IconSlot";
import type { SkillIcons } from "@/components/sections/skill-icons";

/**
 * One more arrangement each for Skills and Testimonials: typographic, with no
 * cards. They show the same categories, levels and quotes as the others.
 */

/** Each category is a ruled row: its name on the left, its skills with their level on the right. */
export function SkillsLedger({ categories, listLabel, icons }: { categories: SkillCategoryWithSkills[]; listLabel: string; icons: SkillIcons }) {
  return (
    <div className="mt-12 divide-y divide-[var(--color-border)] border-y border-[var(--color-border-strong)]">
      {categories.map((category, index) => (
        <Reveal key={category.id} delay={index * 0.04} className="grid grid-cols-1 gap-6 py-8 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] md:gap-12">
          <div>
            <div className="flex items-center gap-3">
              <IconSlot>{icons.category(category.id, "nav")}</IconSlot>
              <h3 className="font-display text-xl font-semibold text-[var(--color-text)] [overflow-wrap:anywhere]">{category.title}</h3>
            </div>
            {category.description && <p className="mt-2 text-sm text-[var(--color-text-muted)]">{category.description}</p>}
          </div>
          <ul aria-label={fill(listLabel, { category: category.title })} className="grid grid-cols-1 gap-x-10 sm:grid-cols-2">
            {category.skills.map((skill) => (
              <li key={skill.id} className="flex items-baseline justify-between gap-4 border-b border-[var(--color-border)] py-2.5 last:border-b-0 sm:[&:nth-last-child(2):nth-child(odd)]:border-b-0">
                <span className="flex min-w-0 items-center gap-2.5 text-base text-[var(--color-text)]">
                  {icons.skill(skill.id, "sm")}
                  <span className="[overflow-wrap:anywhere]">{skill.name}</span>
                </span>
                <span className="shrink-0 text-sm font-medium tabular-nums text-link">{skill.level}%</span>
              </li>
            ))}
          </ul>
        </Reveal>
      ))}
    </div>
  );
}

/** One quote set very large, the rest in two columns under a rule. Featured quotes come first. */
export function TestimonialsStatement({ items }: { items: Testimonial[] }) {
  const [lead, ...rest] = items;
  if (!lead) return null;
  return (
    <div className="mt-12">
      <Reveal>
        <figure>
          <blockquote>
            <p className="font-display text-3xl font-semibold leading-tight tracking-tight text-[var(--color-text)] sm:text-5xl [overflow-wrap:anywhere]">
              &ldquo;{lead.quote}&rdquo;
            </p>
          </blockquote>
          <figcaption className="mt-8 text-base text-[var(--color-text-muted)]">
            <span className="font-medium text-[var(--color-text)]">{lead.authorName}</span>
            {`, ${lead.authorRole}`}
            {lead.authorCompany ? `, ${lead.authorCompany}` : ""}
          </figcaption>
        </figure>
      </Reveal>
      {rest.length > 0 && (
        <ul className="mt-14 grid grid-cols-1 gap-x-12 gap-y-10 border-t border-[var(--color-border-strong)] pt-10 md:grid-cols-2">
          {rest.map((item, index) => (
            <Reveal as="li" key={item.id} delay={index * 0.04}>
              <figure>
                <blockquote>
                  <p className="text-base leading-relaxed text-[var(--color-text)] [overflow-wrap:anywhere]">&ldquo;{item.quote}&rdquo;</p>
                </blockquote>
                <figcaption className="mt-4 text-sm text-[var(--color-text-muted)]">
                  <span className="font-medium text-[var(--color-text)]">{item.authorName}</span>
                  {`, ${item.authorRole}`}
                  {item.authorCompany ? `, ${item.authorCompany}` : ""}
                </figcaption>
              </figure>
            </Reveal>
          ))}
        </ul>
      )}
    </div>
  );
}
