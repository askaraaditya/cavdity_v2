import {
  PROJECTS_LAYOUT_OPTIONS,
  SKILLS_LAYOUT_OPTIONS,
  TEMPLATE_OPTIONS,
  TEMPLATE_RECOMMENDED,
  TESTIMONIALS_LAYOUT_OPTIONS,
  type Option,
} from "@/lib/appearance";
import { LAYOUT_LABELS, TEMPLATE_LAYOUTS } from "@/lib/section-layouts";
import { GlassCard } from "@/components/ui/GlassCard";

/**
 * What each template does below its hero, in one table. The first four columns
 * belong to the template and change with it; the last three are the layouts the
 * template recommends, which the Appearance page applies only when asked.
 */

function labelOf(options: readonly Option<string>[], value: string): string {
  return options.find((option) => option.value === value)?.label ?? value;
}

export function TemplateComposition() {
  return (
    <GlassCard className="mt-8 space-y-4">
      <div>
        <h2 className="text-sm font-semibold">How each template arranges the page</h2>
        <p className="mt-1 text-sm text-[var(--color-text-muted)]">
          Every template has its own arrangement of About, Experience, Contact and the footer. Switching template changes them all and keeps every word you wrote.
        </p>
      </div>
      <div tabIndex={0} role="region" aria-label="Template arrangements" className="overflow-x-auto rounded-[var(--radius-md)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-link)]">
        <table className="w-full min-w-[56rem] border-collapse text-left text-xs">
          <caption className="sr-only">The arrangement each template gives the sections under its hero</caption>
          <thead>
            <tr className="border-b border-[var(--color-border-strong)] text-[var(--color-text-subtle)]">
              <th scope="col" className="py-2 pe-3 font-semibold">Template</th>
              <th scope="col" className="py-2 pe-3 font-semibold">About</th>
              <th scope="col" className="py-2 pe-3 font-semibold">Experience</th>
              <th scope="col" className="py-2 pe-3 font-semibold">Contact</th>
              <th scope="col" className="py-2 pe-3 font-semibold">Footer</th>
              <th scope="col" className="py-2 pe-3 font-semibold">Projects</th>
              <th scope="col" className="py-2 pe-3 font-semibold">Skills</th>
              <th scope="col" className="py-2 font-semibold">Testimonials</th>
            </tr>
          </thead>
          <tbody>
            {TEMPLATE_OPTIONS.map((template) => {
              const layouts = TEMPLATE_LAYOUTS[template.value];
              const recommended = TEMPLATE_RECOMMENDED[template.value];
              return (
                <tr key={template.value} className="border-b border-[var(--color-border)] align-top">
                  <th scope="row" className="py-3 pe-3 font-semibold text-[var(--color-text)]">{template.label}</th>
                  <td className="py-3 pe-3" title={LAYOUT_LABELS.about[layouts.about]}>{layouts.about}</td>
                  <td className="py-3 pe-3" title={LAYOUT_LABELS.experience[layouts.experience]}>{layouts.experience}</td>
                  <td className="py-3 pe-3" title={LAYOUT_LABELS.contact[layouts.contact]}>{layouts.contact}</td>
                  <td className="py-3 pe-3" title={LAYOUT_LABELS.footer[layouts.footer]}>{layouts.footer}</td>
                  <td className="py-3 pe-3 text-[var(--color-text-muted)]">{labelOf(PROJECTS_LAYOUT_OPTIONS, recommended.projectsLayout)}</td>
                  <td className="py-3 pe-3 text-[var(--color-text-muted)]">{labelOf(SKILLS_LAYOUT_OPTIONS, recommended.skillsLayout)}</td>
                  <td className="py-3 text-[var(--color-text-muted)]">{labelOf(TESTIMONIALS_LAYOUT_OPTIONS, recommended.testimonialsLayout)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </GlassCard>
  );
}
