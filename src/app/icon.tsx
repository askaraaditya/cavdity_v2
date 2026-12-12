import { renderIcon } from "@/lib/seo/share-image";

export const dynamic = "force-dynamic";

export const size = { width: 48, height: 48 };
export const contentType = "image/png";

export default async function Icon() {
  return renderIcon(size.width);
}
