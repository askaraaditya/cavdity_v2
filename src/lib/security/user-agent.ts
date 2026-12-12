/**
 * A short, human label for the device list ("Firefox on Linux"), taken from the
 * User-Agent header. The raw header is never stored: it is long, easy to forge
 * and carries more detail than the person needs to recognise their own device.
 */

const MAX_LENGTH = 60;

const BROWSERS: readonly (readonly [RegExp, string])[] = [
  [/edg(e|a|ios)?\//i, "Edge"],
  [/opr\/|opera/i, "Opera"],
  [/firefox\/|fxios\//i, "Firefox"],
  [/(chrome|chromium|crios)\//i, "Chrome"],
  [/safari\//i, "Safari"],
];

const SYSTEMS: readonly (readonly [RegExp, string])[] = [
  [/windows/i, "Windows"],
  [/android/i, "Android"],
  [/iphone|ipad|ipod/i, "iOS"],
  [/cros/i, "ChromeOS"],
  [/mac os x|macintosh/i, "macOS"],
  [/linux|x11/i, "Linux"],
];

export function describeUserAgent(userAgent: string | null | undefined): string {
  const text = userAgent ?? "";
  const browser = BROWSERS.find(([pattern]) => pattern.test(text))?.[1];
  const system = SYSTEMS.find(([pattern]) => pattern.test(text))?.[1];
  const label = browser && system ? `${browser} on ${system}` : (browser ?? system ?? "Unknown device");
  return label.slice(0, MAX_LENGTH);
}
