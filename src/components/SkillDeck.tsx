"use client";

import * as React from "react";
import type { SkillCategoryWithSkills } from "@/lib/queries/skills";
import type { SkillIconNodes } from "@/components/sections/skill-icons";
import { cn } from "@/lib/utils";
import { SkillChip } from "@/components/SkillChip";
import { IconSlot } from "@/components/icons/IconSlot";
import { useCopy } from "@/components/CopyProvider";
import { fill } from "@/lib/copy/format";

/** Resting tilt of each card in the fan, repeated when there are more categories than entries. Full class names for Tailwind. */
const DECK_TILT = ["md:-rotate-3", "md:-rotate-1", "md:rotate-1", "md:rotate-3"] as const;

interface SkillDeckProps {
  categories: SkillCategoryWithSkills[];
  /** Icons drawn on the server, by category id and skill id. Without them the deck is text only. */
  icons?: SkillIconNodes;
}

/**
 * Skills as a fanned deck of category cards. Choosing a card (click, tap or
 * arrow keys) lifts it and shows its skills below. It is a standard tabs
 * widget underneath: one tab stop, arrow keys, Home and End to move,
 * and every panel stays in the HTML (only hidden) so the whole skill list is
 * readable by search engines and by anyone without JavaScript.
 */
export function SkillDeck({ categories, icons }: SkillDeckProps) {
  const copy = useCopy();
  const [active, setActive] = React.useState(0);
  const tabs = React.useRef<(HTMLButtonElement | null)[]>([]);

  function select(index: number) {
    setActive(index);
    tabs.current[index]?.focus();
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLButtonElement>, index: number) {
    const last = categories.length - 1;
    const next: Record<string, number> = {
      ArrowRight: index === last ? 0 : index + 1,
      ArrowDown: index === last ? 0 : index + 1,
      ArrowLeft: index === 0 ? last : index - 1,
      ArrowUp: index === 0 ? last : index - 1,
      Home: 0,
      End: last,
    };
    if (event.key in next) {
      event.preventDefault();
      select(next[event.key]);
    }
  }

  return (
    <div>
      <div role="tablist" aria-label={copy.a11y.skillCategories} className="flex flex-wrap gap-3 pb-2 md:gap-4 md:pt-4">
        {categories.map((category, index) => {
          const selected = index === active;
          return (
            <button
              key={category.id}
              ref={(node) => {
                tabs.current[index] = node;
              }}
              type="button"
              role="tab"
              id={`deck-tab-${category.id}`}
              aria-selected={selected}
              aria-controls={`deck-panel-${category.id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setActive(index)}
              onKeyDown={(event) => handleKeyDown(event, index)}
              className={cn(
                "glass flex min-h-28 w-full flex-col justify-between rounded-[var(--radius-xl)] p-5 text-left sm:w-[calc(50%-0.75rem)] md:w-52",
                "transition-[translate,rotate,box-shadow] duration-[var(--duration-base)] ease-[var(--ease-out-expo)]",
                "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--color-link)]",
                selected
                  ? "shadow-[var(--shadow-glass)] ring-2 ring-[var(--color-link)] md:-translate-y-3 md:rotate-0"
                  : cn("hover:-translate-y-1", DECK_TILT[index % DECK_TILT.length]),
              )}
            >
              <span className="flex flex-col gap-2.5">
                <IconSlot>{icons?.category[category.id]}</IconSlot>
                <span className="font-display text-lg font-semibold text-[var(--color-text)] [overflow-wrap:anywhere]">
                  {category.title}
                </span>
              </span>
              <span className="mt-3 text-xs text-[var(--color-text-muted)]">
                {fill(category.skills.length === 1 ? copy.skills.countOne : copy.skills.countMany, {
                  count: category.skills.length,
                })}
              </span>
            </button>
          );
        })}
      </div>

      {categories.map((category, index) => (
        <div
          key={category.id}
          role="tabpanel"
          id={`deck-panel-${category.id}`}
          aria-labelledby={`deck-tab-${category.id}`}
          hidden={index !== active}
          className="glass mt-6 rounded-[var(--radius-xl)] p-6 sm:p-8"
        >
          <h3 className="font-display text-lg font-semibold text-[var(--color-text)]">{category.title}</h3>
          <p className="mt-1 text-sm text-[var(--color-text-muted)]">{category.description}</p>
          <ul className="mt-6 flex flex-wrap gap-2" aria-label={fill(copy.a11y.skillList, { category: category.title })}>
            {category.skills.map((skill) => (
              <SkillChip key={skill.id} name={skill.name} level={skill.level} icon={icons?.skill[skill.id]} />
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
