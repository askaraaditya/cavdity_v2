import { ImageResponse } from "next/og";
import { siteConfig } from "@/lib/site-config";
import { getSiteUrl } from "@/lib/env";
import { getSiteCopy } from "@/lib/queries/copy";
import { getPublicProfile } from "@/lib/queries/profile";

/**
 * The picture shown when a link to the site is shared (Open Graph and
 * Twitter cards) and the browser-tab icons. They are drawn from the same
 * brand, name, role and tagline the admin edits, so a change on the Content
 * or Profile page reaches link previews too.
 *
 * `next/og` renders JSX to PNG outside the browser: it has no access to the
 * site's CSS variables, so the three colours below mirror the default
 * `--color-primary` and dark surface tokens in globals.css, and styles are
 * written as the style objects this renderer requires.
 */
const SHARE_BACKGROUND = "#0b1020";
const SHARE_TEXT = "#f5f7ff";
const SHARE_MUTED = "#aab4d4";
const SHARE_ACCENT = "#0a66ff";

export const SHARE_IMAGE_SIZE = { width: 1200, height: 630 } as const;
export const SHARE_IMAGE_TYPE = "image/png";

/** Keeps one long sentence from overflowing the card. */
function clamp(text: string, limit: number): string {
  return text.length <= limit ? text : `${text.slice(0, limit - 1).trimEnd()}…`;
}

export async function shareImageAlt(): Promise<string> {
  const copy = await getSiteCopy();
  return copy.seo.imageAlt;
}

export async function renderShareImage(): Promise<ImageResponse> {
  const [copy, profile] = await Promise.all([getSiteCopy(), getPublicProfile()]);
  const host = new URL(getSiteUrl(siteConfig.url)).host;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: SHARE_BACKGROUND,
          color: SHARE_TEXT,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div
            style={{
              width: 20,
              height: 20,
              borderRadius: 10,
              background: SHARE_ACCENT,
            }}
          />
          <div style={{ fontSize: 30, letterSpacing: 4, textTransform: "uppercase", color: SHARE_MUTED }}>
            {clamp(copy.brand.name, 40)}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ fontSize: 88, fontWeight: 700, lineHeight: 1.05 }}>{clamp(profile.name, 48)}</div>
          <div style={{ fontSize: 44, color: SHARE_ACCENT, lineHeight: 1.2 }}>{clamp(profile.role, 70)}</div>
          <div style={{ fontSize: 30, color: SHARE_MUTED, lineHeight: 1.35, maxWidth: 980 }}>
            {clamp(profile.tagline, 150)}
          </div>
        </div>

        <div style={{ display: "flex", fontSize: 28, color: SHARE_MUTED }}>{host}</div>
      </div>
    ),
    { ...SHARE_IMAGE_SIZE },
  );
}

/** A square tab icon: the first letter of the brand on the accent colour. */
export async function renderIcon(size: number): Promise<ImageResponse> {
  const copy = await getSiteCopy();
  const letter = Array.from(copy.brand.name.trim())[0]?.toUpperCase() ?? "C";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: SHARE_ACCENT,
          color: SHARE_TEXT,
          fontSize: Math.round(size * 0.66),
          fontWeight: 700,
          borderRadius: Math.round(size * 0.22),
        }}
      >
        {letter}
      </div>
    ),
    { width: size, height: size },
  );
}
