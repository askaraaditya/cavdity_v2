import { Check } from "lucide-react";
import { Button } from "@/components/ui/Button";
import type { IconSizeName } from "@/components/icons/Icon";
import type { ItemIcons } from "@/components/sections/section-icons";
import type { SectionItem } from "@/db/schema";
import { linkAttributes } from "@/lib/links";
import { cn } from "@/lib/utils";

interface ItemIconProps {
  icons: ItemIcons;
  id: string;
  size?: IconSizeName;
  className?: string;
}

/** The icon beside an item title, drawn only when the item has one so a title never carries an empty gap. */
export function ItemIcon({ icons, id, size = "md", className }: ItemIconProps) {
  const icon = icons(id, size);
  if (!icon) return null;
  return <span className={cn("shrink-0 text-[var(--color-link)]", className)}>{icon}</span>;
}

/** The two-digit position of an item, shown as 01, 02 and so on. */
export function ordinal(index: number): string {
  return String(index + 1).padStart(2, "0");
}

/** Text the admin typed, drawn as plain paragraphs split at blank lines. Never interpreted as markup. */
export function Paragraphs({ text, className }: { text: string; className?: string }) {
  const blocks = text
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean);
  return (
    <>
      {blocks.map((block, index) => (
        <p key={index} className={cn("whitespace-pre-line", className)}>
          {block}
        </p>
      ))}
    </>
  );
}

interface PointsListProps {
  points: readonly string[];
  /** Read aloud before the list; not shown. */
  label: string;
  /** Draw in the colour of the surrounding text instead of the muted and link colours, for a coloured panel. */
  inherit?: boolean;
  className?: string;
}

/** What an item includes: one line each, with a check mark. */
export function PointsList({ points, label, inherit = false, className }: PointsListProps) {
  if (points.length === 0) return null;
  return (
    <ul aria-label={label} className={cn("space-y-2 text-sm", inherit ? "text-current" : "text-[var(--color-text-muted)]", className)}>
      {points.map((point, index) => (
        <li key={index} className="flex items-start gap-2.5">
          <Check className={cn("mt-0.5 h-4 w-4 shrink-0", !inherit && "text-[var(--color-link)]")} aria-hidden="true" />
          <span>{point}</span>
        </li>
      ))}
    </ul>
  );
}

interface ItemLinkProps {
  item: SectionItem;
  /** "inverse" is for a panel filled with the primary colour: the button takes the panel's text colour as its fill. */
  variant?: "primary" | "secondary" | "inverse";
  className?: string;
}

/** The call-to-action of an item, when it has both a label and an address. */
export function ItemLink({ item, variant = "secondary", className }: ItemLinkProps) {
  if (!item.ctaLabel || !item.ctaUrl) return null;
  const { href, target, rel } = linkAttributes(item.ctaUrl);
  if (variant === "inverse") {
    return (
      <a
        href={href}
        target={target}
        rel={rel}
        className={cn(
          "inline-flex items-center justify-center rounded-[var(--radius-full)] bg-[var(--color-on-primary)] px-4 py-2 text-sm font-semibold text-[var(--color-primary)] transition-transform duration-[var(--tpl-hover-duration)] hover:-translate-y-0.5 motion-reduce:transition-none",
          className,
        )}
      >
        {item.ctaLabel}
      </a>
    );
  }
  return (
    <Button href={href} target={target} rel={rel} variant={variant} size="sm" className={className}>
      {item.ctaLabel}
    </Button>
  );
}
