import { BRANDS, type BrandName } from "@/components/icons/registry";
import { ICON_SIZES, type IconSizeName } from "@/components/icons/Icon";
import { cn } from "@/lib/utils";

export interface BrandMarkProps {
  name: BrandName;
  size?: IconSizeName | number;
  /** Spoken name. Leave out when the technology's name is written next to the mark. */
  label?: string;
  className?: string;
}

/**
 * The logo of a technology (a language, framework or tool), filled in the
 * current text colour so it matches every template and both colour modes.
 * Marks come from Simple Icons (CC0); see src/components/icons/registry/brands.ts.
 */
export function BrandMark({ name, size = "md", label, className }: BrandMarkProps) {
  const pixels = typeof size === "number" ? size : ICON_SIZES[size];
  return (
    <svg
      viewBox="0 0 24 24"
      width={pixels}
      height={pixels}
      fill="currentColor"
      focusable="false"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      data-brand={name}
      data-icon-size={typeof size === "string" ? size : undefined}
      className={cn("brand-mark shrink-0", className)}
    >
      <path d={BRANDS[name].d} />
    </svg>
  );
}
