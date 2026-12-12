import { cache } from "react";
import { cookies, headers } from "next/headers";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { siteSettings } from "@/db/schema";
import { auth } from "@/auth";
import { DEFAULT_APPEARANCE, normalizeAppearance, type Appearance } from "@/lib/appearance";
import {
  PREVIEW_MODE_HEADER,
  PREVIEW_TEMPLATE_HEADER,
  parsePreviewMode,
  parsePreviewTemplate,
  previewAppearance,
} from "@/lib/preview-route";

/** The settings are a singleton: one site, always stored under this id. */
export const SETTINGS_ROW_ID = 1;

/** Name of the httpOnly cookie that carries an admin's unsaved preview. */
export const PREVIEW_COOKIE = "appearance_preview";

/**
 * The saved appearance. A failure to read the table (for example a deploy
 * that reached production before migration 0006 was applied) must not take
 * the whole site down for a cosmetic setting, so it logs and falls back to
 * the defaults instead of throwing. Wrapped in React's cache() so the root
 * layout and the page share one query per request.
 */
export const getSavedAppearance = cache(async (): Promise<Appearance> => {
  try {
    const [row] = await db.select().from(siteSettings).where(eq(siteSettings.id, SETTINGS_ROW_ID)).limit(1);
    return normalizeAppearance(row ?? null);
  } catch (error) {
    console.error("[getSavedAppearance] could not read site_settings, using defaults:", error);
    return DEFAULT_APPEARANCE;
  }
});

export interface ResolvedAppearance {
  appearance: Appearance;
  /** True only for a signed-in admin who started a preview and has not saved or exited it. */
  previewing: boolean;
}

/**
 * What the site should render for this request. Normally the saved
 * appearance. A preview cookie is honoured ONLY when the request carries a
 * valid admin session, so a visitor who forges the cookie gets the saved
 * look and nothing else. The cookie's contents are re-validated through
 * normalizeAppearance, never trusted as-is.
 */
export const getResolvedAppearance = cache(async (): Promise<ResolvedAppearance> => {
  const saved = await getSavedAppearance();

  // The Template Manager's /preview/<template> route: the proxy sets these headers for a signed-in
  // admin only, and the session is checked again here, so a forged header changes nothing.
  const requestHeaders = await headers();
  const previewTemplate = parsePreviewTemplate(requestHeaders.get(PREVIEW_TEMPLATE_HEADER));
  if (previewTemplate) {
    const session = await auth();
    if (session?.user) {
      const mode = parsePreviewMode(requestHeaders.get(PREVIEW_MODE_HEADER));
      return { appearance: previewAppearance(saved, previewTemplate, mode), previewing: false };
    }
  }

  const cookieStore = await cookies();
  const raw = cookieStore.get(PREVIEW_COOKIE)?.value;
  if (!raw) return { appearance: saved, previewing: false };

  const session = await auth();
  if (!session?.user) return { appearance: saved, previewing: false };

  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) return { appearance: saved, previewing: false };
    return { appearance: normalizeAppearance(parsed as Partial<Record<keyof Appearance, unknown>>), previewing: true };
  } catch {
    return { appearance: saved, previewing: false };
  }
});
