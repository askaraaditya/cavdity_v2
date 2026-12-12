import { renderShareImage, shareImageAlt, SHARE_IMAGE_SIZE, SHARE_IMAGE_TYPE } from "@/lib/seo/share-image";

// The picture reads the saved profile and texts, so it is drawn per request, like the page itself.
export const dynamic = "force-dynamic";

export const size = SHARE_IMAGE_SIZE;
export const contentType = SHARE_IMAGE_TYPE;

export async function generateImageMetadata() {
  return [{ id: "share", alt: await shareImageAlt(), size: SHARE_IMAGE_SIZE, contentType: SHARE_IMAGE_TYPE }];
}

export default async function OpenGraphImage() {
  return renderShareImage();
}
