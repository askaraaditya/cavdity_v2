import { TEMPLATE_BAND_HERO, type Template } from "@/lib/appearance";
import { cn } from "@/lib/utils";

interface TemplateThumbProps {
  template: Template;
  /** The thumbnail is drawn in this mode; it never changes the saved colour mode. */
  mode: "light" | "dark";
  /** Taller drawing for the large preview next to the form. */
  size?: "card" | "large";
}

/**
 * A miniature of one website template, drawn with that template's own
 * design tokens. The scope element carries the same data-* attributes the
 * public page puts on <html>, so the colours, display face, highlight style
 * and button shape come from the real stylesheet rather than a screenshot.
 * "classic" sets no data-template, exactly like the live site, and shows the
 * default Cavdity look.
 *
 * Static markup only: nothing in it is focusable, so it is hidden from
 * assistive technology. The option label next to it carries the name.
 */
export function TemplateThumb({ template, mode, size = "card" }: TemplateThumbProps) {
  const band = TEMPLATE_BAND_HERO[template];
  const classic = template === "classic";

  return (
    <span
      aria-hidden="true"
      data-scope="preview"
      data-theme="default"
      data-template={classic ? undefined : template}
      data-components={classic ? "glass" : undefined}
      data-accent={classic ? "blue" : undefined}
      data-mode={mode}
      className={cn(
        "theme-scope relative block overflow-hidden rounded-[var(--radius-md)] border border-[var(--color-border)] text-left",
        size === "large" ? "h-72" : "h-40",
      )}
    >
      {/* Hero: a coloured band when the template paints one, the page itself otherwise. */}
      <span
        className={cn(
          "block px-3 pb-4",
          band && "bg-[linear-gradient(160deg,var(--band-bg),var(--band-bg-end))] text-[var(--band-text)]",
        )}
      >
        <span className="flex items-center justify-between py-2 text-[9px] leading-none">
          <span className="font-display text-[11px] font-semibold">Cavdity</span>
          <span className="flex items-center gap-2">
            <span className="h-[3px] w-5 rounded-full bg-current opacity-40" />
            <span className="h-[3px] w-5 rounded-full bg-current opacity-40" />
            <span className="h-3 w-7 rounded-[var(--radius-full)] bg-primary" />
          </span>
        </span>

        <span className="mt-2 block font-display text-xl leading-[1.05]">
          My{" "}
          {/* On a band the highlight is a colour chosen against the band; elsewhere it is the template's own pill or italic. */}
          <span className={band ? "text-[var(--band-highlight)]" : "title-highlight"}>work</span>
        </span>
        <span className="mt-1.5 block h-[3px] w-2/3 rounded-full bg-current opacity-30" />
        <span className="mt-1 block h-[3px] w-1/2 rounded-full bg-current opacity-30" />

        <span className="mt-3 flex items-center gap-2">
          <span
            className={cn(
              "block h-4 w-14 rounded-[var(--radius-full)]",
              band ? "bg-[var(--band-cta-bg)]" : "bg-primary",
            )}
          />
          <span className="block h-4 w-10 rounded-[var(--radius-full)] border border-current opacity-50" />
        </span>
      </span>

      {/* Content: the card style the template gives to projects and testimonials. */}
      <span className="mt-2.5 flex gap-2 px-3">
        <span className="glass block h-8 flex-1 rounded-[var(--radius-lg)]" />
        <span className="glass block h-8 flex-1 rounded-[var(--radius-lg)]" />
        {size === "large" && <span className="glass hidden h-8 flex-1 rounded-[var(--radius-lg)] sm:block" />}
      </span>
    </span>
  );
}
