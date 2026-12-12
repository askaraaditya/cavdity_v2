import { renderShareImage, shareImageAlt, SHARE_IMAGE_SIZE, SHARE_IMAGE_TYPE } from "@/lib/seo/share-image";

export const dynamic = "force-dynamic";

export const size = SHARE_IMAGE_SIZE;
export const contentType = SHARE_IMAGE_TYPE;

export async function generateImageMetadata() {
  return [{ id: "share", alt: await shareImageAlt(), size: SHARE_IMAGE_SIZE, contentType: SHARE_IMAGE_TYPE }];
}

export default async function TwitterImage() {
  return renderShareImage();
}
