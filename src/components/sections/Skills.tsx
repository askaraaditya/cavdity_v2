import { getPublishedSkillCategories } from "@/lib/queries/skills";
import { getSiteCopy } from "@/lib/queries/copy";
import { fill } from "@/lib/copy/format";
import type { SkillsLayout } from "@/lib/appearance";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Container } from "@/components/ui/Container";
import { GlassCard } from "@/components/ui/GlassCard";
import { Icon } from "@/components/icons/Icon";
import { IconSlot } from "@/components/icons/IconSlot";
import { Reveal } from "@/components/ui/Reveal";
import { SkillBar } from "@/components/SkillBar";
import {
  SkillChip,
  SKILL_CORE_LEVEL,
  SKILL_STRONG_LEVEL,
} from "@/components/SkillChip";
import { SkillDeck } from "@/components/SkillDeck";
import { SkillsLedger } from "@/components/sections/layouts/SkillsTestimonialsLayouts";
import { drawSkillIcons, loadSkillIcons } from "@/components/sections/skill-icons";

interface SkillsProps {
  /** Chosen by the admin in Appearance. */
  layout?: SkillsLayout;
}

export async function Skills({ layout = "bars" }: SkillsProps) {
  const [categories, { skills: copy, a11y }] = await Promise.all([getPublishedSkillCategories(), getSiteCopy()]);
  const icons = await loadSkillIcons(categories);
  const showLedger = layout === "ledger" && categories.length > 0;
  const showDeck = layout === "deck" && categories.length > 0;

  return (
    <section id="skills" className="px-6 py-24 sm:px-8 lg:px-12">
      <Container>
        <Reveal>
          <SectionHeading
            eyebrow={copy.eyebrow}
            title={copy.title}
            highlight={copy.highlight}
            description={copy.description}
          />
        </Reveal>

        {showLedger && <SkillsLedger categories={categories} listLabel={a11y.skillList} icons={icons} />}

        {showDeck && (
          <Reveal className="mt-12">
            <SkillDeck categories={categories} icons={drawSkillIcons(icons, categories, { category: "lg", skill: "sm" })} />
          </Reveal>
        )}

        {!showLedger && !showDeck && (
          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2">
            {categories.length === 0 && (
              <GlassCard className="col-span-full flex flex-col items-center gap-4 border-dashed py-14 text-center">
                <Icon name="code-editor" size="feature" className="text-[var(--color-primary)]" />
                <p className="max-w-md text-base text-[var(--color-text-muted)]">{copy.empty}</p>
              </GlassCard>
            )}
            {categories.map((category, index) => (
              <Reveal key={category.id} delay={index * 0.05}>
                <GlassCard interactive className="h-full">
                  <div className="flex items-center gap-3">
                    <IconSlot>{icons.category(category.id, "nav")}</IconSlot>
                    <h3 className="font-display text-lg font-semibold text-[var(--color-text)]">
                      {category.title}
                    </h3>
                  </div>
                  <p className="mt-1 text-sm text-[var(--color-text-muted)]">
                    {category.description}
                  </p>

                  {layout === "bars" ? (
                    <ul className="mt-6 space-y-4">
                      {category.skills.map((skill) => (
                        <li key={skill.id}>
                          <SkillBar name={skill.name} level={skill.level} icon={icons.skill(skill.id, "md")} />
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <ul
                      className="mt-6 flex flex-wrap gap-2"
                      aria-label={fill(a11y.skillList, { category: category.title })}
                    >
                      {category.skills.map((skill) => (
                        <SkillChip
                          key={skill.id}
                          name={skill.name}
                          level={skill.level}
                          icon={icons.skill(skill.id, "sm")}
                        />
                      ))}
                    </ul>
                  )}
                </GlassCard>
              </Reveal>
            ))}
          </div>
        )}

        {layout === "chips" && categories.length > 0 && copy.legend && (
          <p className="mt-6 text-center text-xs text-[var(--color-text-subtle)]">
            {fill(copy.legend, { core: SKILL_CORE_LEVEL, strong: SKILL_STRONG_LEVEL })}
          </p>
        )}
      </Container>
    </section>
  );
}
