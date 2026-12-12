import { cookies } from "next/headers";
import { PREVIEW_COOKIE } from "@/lib/queries/appearance";
import type { Appearance } from "@/lib/appearance";

/** A preview lasts half an hour, then the site goes back to the saved look on its own. */
const PREVIEW_MAX_AGE_SECONDS = 30 * 60;

/**
 * Stores an unsaved look in the short-lived httpOnly preview cookie. The root
 * layout only honours it for a signed-in admin (see getResolvedAppearance), so
 * writing it never changes what a visitor sees. Always pass a COMPLETE
 * appearance: the cookie is the whole look, not a patch.
 */
export async function setPreviewCookie(appearance: Appearance): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(PREVIEW_COOKIE, JSON.stringify(appearance), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: PREVIEW_MAX_AGE_SECONDS,
  });
}
