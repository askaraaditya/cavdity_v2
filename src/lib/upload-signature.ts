/**
 * Checks that an uploaded file really is what its declared type says.
 *
 * The browser sends a type with every file, but it is only a label the sender
 * chooses. Before a file is forwarded to the media host, its first bytes (the
 * "magic number" every image and video format starts with) have to agree with
 * that label, so an HTML page or a script renamed to .png is refused here.
 * Pure and dependency free, so it is unit tested directly.
 */

export type UploadKind = "jpeg" | "png" | "gif" | "webp" | "mp4" | "quicktime" | "webm";

/** How many bytes from the start of a file are needed to tell the kinds apart. */
export const SIGNATURE_BYTES = 16;

const QUICKTIME_ATOMS = ["moov", "mdat", "wide", "free", "skip"] as const;

function hasText(bytes: Uint8Array, offset: number, text: string): boolean {
  if (bytes.length < offset + text.length) return false;
  for (let i = 0; i < text.length; i++) {
    if (bytes[offset + i] !== text.charCodeAt(i)) return false;
  }
  return true;
}

function hasBytes(bytes: Uint8Array, expected: readonly number[]): boolean {
  return bytes.length >= expected.length && expected.every((value, index) => bytes[index] === value);
}

/** The kind of file the bytes start like, or null when they match none of the supported formats. */
export function detectUploadKind(bytes: Uint8Array): UploadKind | null {
  if (hasBytes(bytes, [0xff, 0xd8, 0xff])) return "jpeg";
  if (hasBytes(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "png";
  if (hasText(bytes, 0, "GIF87a") || hasText(bytes, 0, "GIF89a")) return "gif";
  if (hasText(bytes, 0, "RIFF") && hasText(bytes, 8, "WEBP")) return "webp";
  if (hasBytes(bytes, [0x1a, 0x45, 0xdf, 0xa3])) return "webm";
  if (hasText(bytes, 4, "ftyp")) return hasText(bytes, 8, "qt  ") ? "quicktime" : "mp4";
  if (QUICKTIME_ATOMS.some((atom) => hasText(bytes, 4, atom))) return "quicktime";
  return null;
}

const ACCEPTED_KINDS: Readonly<Record<string, readonly UploadKind[]>> = {
  "image/jpeg": ["jpeg"],
  "image/png": ["png"],
  "image/webp": ["webp"],
  "image/gif": ["gif"],
  "video/mp4": ["mp4"],
  "video/webm": ["webm"],
  // Some QuickTime files carry an MP4 style brand, so both are accepted for this label.
  "video/quicktime": ["quicktime", "mp4"],
};

/** True when the file's first bytes are a format the declared type allows. Unknown declared types never match. */
export function matchesDeclaredType(declaredType: string, bytes: Uint8Array): boolean {
  const accepted = Object.hasOwn(ACCEPTED_KINDS, declaredType) ? ACCEPTED_KINDS[declaredType] : undefined;
  if (!accepted) return false;
  const kind = detectUploadKind(bytes);
  return kind !== null && accepted.includes(kind);
}
