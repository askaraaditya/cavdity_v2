import { cn } from "@/lib/utils";

interface SectionHeadingProps {
  eyebrow?: string;
  title: string;
  /** A phrase inside `title` to emphasise. Templates paint it (pill, outline, italic); the classic look leaves it plain. */
  highlight?: string;
  description?: string;
  align?: "left" | "center";
  className?: string;
}

/**
 * Consistent heading block (eyebrow label + H2 + supporting copy) used at
 * the top of every major section, so heading hierarchy and spacing never
 * drift between sections. The eyebrow's look (case, tracking, tag or plain
 * text) is a theme decision defined in globals.css.
 */
/** Splits the title around the first occurrence of the highlight, or returns it whole when it is absent. */
function splitTitle(title: string, highlight: string | undefined): [string, string, string] | null {
  if (!highlight) return null;
  const at = title.indexOf(highlight);
  if (at === -1) return null;
  return [title.slice(0, at), highlight, title.slice(at + highlight.length)];
}

export function SectionHeading({
  eyebrow,
  title,
  highlight,
  description,
  align = "left",
  className,
}: SectionHeadingProps) {
  const parts = splitTitle(title, highlight);

  return (
    <div
      className={cn(
        "max-w-2xl",
        align === "center" && "mx-auto text-center",
        className
      )}
    >
      {eyebrow && <p className={cn("eyebrow", align === "center" && "mx-auto")}>{eyebrow}</p>}
      <h2 className="font-display text-3xl font-semibold tracking-tight text-[var(--color-text)] sm:text-4xl">
        {parts ? (
          <>
            {parts[0]}
            <span className="title-highlight">{parts[1]}</span>
            {parts[2]}
          </>
        ) : (
          title
        )}
      </h2>
      {description && (
        <p className="mt-4 text-base leading-relaxed text-[var(--color-text-muted)] sm:text-lg">
          {description}
        </p>
      )}
    </div>
  );
}
