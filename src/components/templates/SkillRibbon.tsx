/** Enough words per half that the ribbon still overflows very wide screens. */
const MIN_WORDS_PER_HALF = 24;

interface SkillRibbonProps {
  words: readonly string[];
  className?: string;
}

/**
 * A tilted band of words that scrolls sideways, in the template's call-to-action
 * colours. It is decoration only (the same names appear in the Skills section),
 * so it is hidden from assistive technology. It reuses the marquee behaviour of
 * globals.css: hover pauses it, and reduced motion or "motion off" turns it
 * into a static wrapped list with the duplicate copy dropped.
 */
export function SkillRibbon({ words, className }: SkillRibbonProps) {
  if (words.length === 0) return null;
  const copiesPerHalf = Math.max(
    1,
    Math.ceil(MIN_WORDS_PER_HALF / words.length),
  );

  return (
    <div aria-hidden="true" className={className}>
      <div className="ribbon marquee py-3 shadow-[var(--shadow-md)]">
        <div className="marquee-track flex w-max">
          {Array.from({ length: copiesPerHalf * 2 }, (_, copy) => (
            <div
              key={copy}
              className={copy === 0 ? "flex" : "marquee-dup flex"}
            >
              {words.map((word) => (
                <span
                  key={`${copy}-${word}`}
                  className="font-display flex items-center whitespace-nowrap px-5 text-base font-extrabold sm:text-lg"
                >
                  {word}
                  <span className="ml-5 opacity-60">|</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
