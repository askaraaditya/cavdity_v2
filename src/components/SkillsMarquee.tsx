import { getPublishedSkillCategories } from "@/lib/queries/skills";

/** Enough names per half that the ticker still overflows very wide screens. */
const MIN_ITEMS_PER_HALF = 40;

/**
 * A slow, endless ticker of the skills published in the CMS, shown between
 * the hero and the About section. It is purely decorative (the Skills
 * section holds the same information in full), so it is hidden from
 * assistive technology. Hover or focus pauses it; with reduced motion, or
 * motion switched off, it turns into a static wrapped list (globals.css).
 */
export async function SkillsMarquee() {
  const categories = await getPublishedSkillCategories();
  const names = categories.flatMap((category) => category.skills.map((skill) => skill.name));
  if (names.length === 0) return null;

  // Two identical halves, so translating by half the track is a seamless loop.
  // Only the first copy is "real"; every later copy is dropped when motion is off.
  const copiesPerHalf = Math.max(1, Math.ceil(MIN_ITEMS_PER_HALF / names.length));
  const totalCopies = copiesPerHalf * 2;

  return (
    <div
      aria-hidden="true"
      className="marquee overflow-hidden py-6 [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]"
    >
      <div className="marquee-track flex w-max">
        {Array.from({ length: totalCopies }, (_, copy) => (
          <div key={copy} className={copy === 0 ? "flex" : "marquee-dup flex"}>
            {names.map((name) => (
              <span
                key={`${copy}-${name}`}
                className="ui-chip mr-3 whitespace-nowrap px-4 py-2 text-sm font-medium text-[var(--color-text-muted)]"
              >
                {name}
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
