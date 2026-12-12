import { AssetGraphic } from "@/components/icons/AssetGraphic";
import { BrandMark } from "@/components/icons/BrandMark";
import { Icon, type IconSizeName } from "@/components/icons/Icon";
import type { ResolvedIcon } from "@/lib/assets/slot-icon";

export interface SlotIconProps {
  icon: ResolvedIcon;
  size?: IconSizeName | number;
  className?: string;
}

/**
 * One picture in an icon slot, whichever kind the admin chose: a built-in line
 * icon, a technology logo or a file from the Asset Manager. Always decorative
 * (hidden from screen readers), because every slot sits beside the written name
 * of the thing it stands for.
 */
export function SlotIcon({ icon, size = "md", className }: SlotIconProps) {
  switch (icon.kind) {
    case "glyph":
      return <Icon name={icon.name} size={size} className={className} />;
    case "brand":
      return <BrandMark name={icon.name} size={size} className={className} />;
    case "asset":
      return <AssetGraphic asset={icon.asset} size={size} className={className} />;
  }
}
