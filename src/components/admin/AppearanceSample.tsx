import type { Appearance } from "@/lib/appearance";
import { cn } from "@/lib/utils";

interface AppearanceSampleProps {
  appearance: Appearance;
  /** The sample is drawn in this mode; it does not change the saved colour mode. */
  mode: "light" | "dark";
}

/**
 * A miniature of the public homepage that re-themes itself from the form's
 * current choices. The scope element carries its own data-* attributes, so
 * every design token inside resolves to the previewed look regardless of
 * what the admin shell (or the public site) is using. It reflects the
 * theme, component style, accent, colour mode AND the hero, projects,
 * skills and navigation layouts. Entirely static markup: nothing in it is
 * focusable or clickable, so it is hidden from assistive technology.
 */
export function AppearanceSample({ appearance, mode }: AppearanceSampleProps) {
  const { heroLayout, projectsLayout, skillsLayout, navStyle } = appearance;
  const floating = navStyle === "floating";
  // Bento needs three tiles to show a wide one next to two narrow ones; the others read fine with two.
  const sampleProjects = projectsLayout === "bento" ? [0, 1, 2] : [0, 1];

  return (
    <div
      aria-hidden="true"
      data-scope="preview"
      data-theme={appearance.theme}
      data-components={appearance.components}
      data-accent={appearance.accent}
      data-mode={mode}
      className="theme-scope overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border-strong)]/30 text-left"
    >
      {/* Navigation */}
      <div className={cn("px-3 pt-3", !floating && "border-b border-[var(--color-border)] pb-3")}>
        <div
          className={cn(
            "flex items-center justify-between px-3 py-1.5 text-[10px]",
            floating && "glass mx-auto max-w-[85%] rounded-[var(--radius-full)]",
          )}
        >
          <span className="font-display text-xs font-semibold">Cavdity Visual</span>
          <span className="hidden gap-3 text-[var(--color-text-muted)] sm:flex">
            <span>About</span>
            <span>Skills</span>
            <span>Projects</span>
          </span>
          <span className="ui-btn-primary rounded-[var(--radius-full)] px-2.5 py-1 text-[10px] font-semibold">Talk</span>
        </div>
      </div>

      {/* Hero */}
      <div className="px-4 pb-5 pt-5">
        {heroLayout === "split" && (
          <div className="grid grid-cols-[1.4fr_1fr] items-center gap-4">
            <div>
              <p className="font-display text-xl leading-tight text-[var(--color-text)]">Mohamad Aditya</p>
              <p className="font-display text-base leading-tight text-link">Software Engineer</p>
              <p className="mt-2 text-[10px] leading-snug text-[var(--color-text-muted)]">
                Fast, accessible products and the visuals that carry them.
              </p>
              <SampleButtons />
            </div>
            <div className="ui-photo-frame flex aspect-[4/5] items-center justify-center bg-[var(--color-bg-elevated)] font-display text-lg text-link">
              MS
            </div>
          </div>
        )}
        {heroLayout === "centered" && (
          <div className="flex flex-col items-center text-center">
            <div className="ui-photo-frame flex h-12 w-10 items-center justify-center bg-[var(--color-bg-elevated)] font-display text-sm text-link">
              MS
            </div>
            <p className="mt-3 font-display text-xl leading-tight text-[var(--color-text)]">Mohamad Aditya</p>
            <p className="font-display text-base leading-tight text-link">Software Engineer</p>
            <p className="mt-2 max-w-[80%] text-[10px] leading-snug text-[var(--color-text-muted)]">
              Fast, accessible products and the visuals that carry them.
            </p>
            <SampleButtons />
          </div>
        )}
        {heroLayout === "statement" && (
          <div>
            <p className="font-display text-3xl leading-none text-[var(--color-text)]">Mohamad Aditya</p>
            <p className="mt-1 font-display text-base leading-tight text-link">Software Engineer</p>
            <div className="mt-3 flex items-center gap-3">
              <div className="ui-photo-frame flex h-10 w-8 shrink-0 items-center justify-center bg-[var(--color-bg-elevated)] font-display text-xs text-link">
                MS
              </div>
              <p className="flex-1 text-[10px] leading-snug text-[var(--color-text-muted)]">
                Fast, accessible products and the visuals that carry them.
              </p>
              <SampleButtons compact />
            </div>
          </div>
        )}
      </div>

      {/* Projects */}
      <div className="px-4 pb-4">
        <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-[var(--color-text-subtle)]">Projects</p>
        <div
          className={cn(
            "grid gap-2",
            projectsLayout === "grid" && "grid-cols-2",
            projectsLayout === "list" && "grid-cols-1",
            projectsLayout === "bento" && "grid-cols-3",
          )}
        >
          {sampleProjects.map((index) => (
            <div
              key={index}
              className={cn(
                "glass rounded-[var(--radius-lg)] p-2.5",
                projectsLayout === "bento" && index === 0 && "col-span-2",
              )}
            >
              <p className="font-display text-xs text-[var(--color-text)]">Project {index + 1}</p>
              <p className="mt-0.5 text-[9px] leading-snug text-[var(--color-text-muted)]">Short description of the work.</p>
              <span className="ui-chip mt-1.5 inline-block px-2 py-0.5 text-[9px] text-[var(--color-text-muted)]">Next.js</span>
            </div>
          ))}
        </div>
      </div>

      {/* Skills */}
      <div className="px-4 pb-4">
        <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-[var(--color-text-subtle)]">Skills</p>
        {skillsLayout === "bars" ? (
          <div className="space-y-1.5">
            {["w-[92%]", "w-[78%]"].map((width) => (
              <div key={width} className="h-1.5 w-full rounded-[var(--radius-full)] bg-[var(--color-border)]">
                <div className={cn("h-full rounded-[var(--radius-full)] bg-gradient-to-r from-primary to-accent", width)} />
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            <span className="ui-chip border-transparent bg-primary px-2 py-0.5 text-[9px] font-medium text-on-primary">React</span>
            <span className="ui-chip bg-primary/15 px-2 py-0.5 text-[9px] font-medium text-[var(--color-text)]">Node.js</span>
            <span className="ui-chip px-2 py-0.5 text-[9px] font-medium text-[var(--color-text-muted)]">Arduino</span>
          </div>
        )}
      </div>
    </div>
  );
}

function SampleButtons({ compact = false }: { compact?: boolean }) {
  return (
    <div className={cn("flex gap-1.5", compact ? "flex-col" : "mt-3")}>
      <span className="ui-btn-primary rounded-[var(--radius-full)] px-2.5 py-1 text-center text-[10px] font-semibold">
        View projects
      </span>
      <span className="ui-btn-secondary rounded-[var(--radius-full)] px-2.5 py-1 text-center text-[10px] font-semibold">
        Start a project
      </span>
    </div>
  );
}
