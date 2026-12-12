import { ASSET_LIMITS } from "@/lib/assets/limits";
import { extractSvgSource, type SourceSyntax } from "@/lib/assets/source-extract";
import { validatePng, type PngInfo } from "@/lib/assets/png";
import { fetchRemoteAsset } from "@/lib/assets/remote";
import { nameFromFileName } from "@/lib/assets/meta";
import { sanitizeSvg } from "@/lib/assets/svg-sanitize";
import type { SvgElementNode, SvgInfo, SvgIssue } from "@/lib/assets/svg-tree";
import { getExtraAssetHosts } from "@/lib/env";

/**
 * Turns what an admin gave us (a file, pasted code or an address) into either
 * a clean, storable asset or a list of reasons it was refused. This is the one
 * door every asset comes through, for a new upload and for a replacement alike.
 * Nothing is stored here and nothing in the input is ever executed.
 */

export interface AnalyseInput {
  mode: "file" | "paste" | "url";
  file: File | null;
  text: string;
  url: string;
  /** Redraw fixed colours in currentColor so the picture follows the theme. */
  themeColors: boolean;
}

export type Analysis =
  | {
      ok: true;
      kind: "SVG";
      markup: string;
      tree: SvgElementNode;
      info: SvgInfo;
      syntax: SourceSyntax;
      issues: SvgIssue[];
      suggestedName: string;
      sourceNote: string;
    }
  | {
      ok: true;
      kind: "PNG";
      bytes: Uint8Array;
      info: PngInfo;
      issues: SvgIssue[];
      suggestedName: string;
      sourceNote: string;
    }
  | { ok: false; issues: SvgIssue[] };

function refuse(code: string, message: string): Analysis {
  return { ok: false, issues: [{ level: "error", code, message }] };
}

const UNSUPPORTED_SIGNATURES: ReadonlyArray<readonly [string, readonly number[]]> = [
  ["JPEG", [0xff, 0xd8, 0xff]],
  ["GIF", [0x47, 0x49, 0x46, 0x38]],
  ["ZIP", [0x50, 0x4b, 0x03, 0x04]],
  ["PDF", [0x25, 0x50, 0x44, 0x46]],
];

function looksLike(bytes: Uint8Array, signature: readonly number[]): boolean {
  return signature.every((byte, index) => bytes[index] === byte);
}

function isWebp(bytes: Uint8Array): boolean {
  const tag = (offset: number) => String.fromCharCode(...Array.from(bytes.subarray(offset, offset + 4)));
  return bytes.length > 12 && tag(0) === "RIFF" && tag(8) === "WEBP";
}

/** The part of an address after the last slash, without the query. */
function lastSegment(address: string): string {
  try {
    return new URL(address).pathname.split("/").filter(Boolean).pop() ?? "";
  } catch {
    return "";
  }
}

function fromBytes(bytes: Uint8Array, fileName: string, sourceNote: string, themeColors: boolean): Analysis {
  const suggestedName = nameFromFileName(fileName) || "Untitled";

  if (looksLike(bytes, [0x89, 0x50, 0x4e, 0x47])) {
    const result = validatePng(bytes);
    if (!result.ok) return { ok: false, issues: result.issues };
    return { ok: true, kind: "PNG", bytes: result.bytes, info: result.info, issues: result.issues, suggestedName, sourceNote };
  }

  const unsupported = UNSUPPORTED_SIGNATURES.find(([, signature]) => looksLike(bytes, signature))?.[0] ?? (isWebp(bytes) ? "WebP" : null);
  if (unsupported) return refuse("unsupported-type", `${unsupported} files are not supported. Use an SVG, a PNG, or a React or Vue component that draws an SVG.`);
  if (bytes.length > ASSET_LIMITS.sourceBytes) return refuse("too-large", `The file is larger than ${Math.round(ASSET_LIMITS.sourceBytes / 1024)} KB.`);

  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return refuse("not-text", "This file is not text and not a PNG, so it cannot be used. Use an SVG, a PNG, or a React or Vue component.");
  }
  if (text.trim() === "") return refuse("empty", "The file is empty.");

  const extracted = extractSvgSource(text, fileName);
  if (!extracted.ok) return { ok: false, issues: extracted.issues };
  const cleaned = sanitizeSvg(extracted.svg, { themeColors });
  if (!cleaned.ok) return { ok: false, issues: [...extracted.notes, ...cleaned.issues] };
  return {
    ok: true,
    kind: "SVG",
    markup: cleaned.markup,
    tree: cleaned.tree,
    info: cleaned.info,
    syntax: extracted.syntax,
    issues: [...extracted.notes, ...cleaned.issues],
    suggestedName,
    sourceNote,
  };
}

export async function analyseInput(input: AnalyseInput): Promise<Analysis> {
  const limit = Math.max(ASSET_LIMITS.sourceBytes, ASSET_LIMITS.pngBytes);

  if (input.mode === "file") {
    const file = input.file;
    if (!file || file.size === 0) return refuse("no-file", "Choose a file first.");
    if (file.size > limit) return refuse("too-large", `The file is larger than ${Math.round(limit / 1024)} KB.`);
    return fromBytes(new Uint8Array(await file.arrayBuffer()), file.name, "", input.themeColors);
  }

  if (input.mode === "paste") {
    const text = input.text;
    if (text.trim() === "") return refuse("no-text", "Paste the SVG code or the component first.");
    if (text.length > ASSET_LIMITS.sourceBytes) return refuse("too-large", `The text is longer than ${Math.round(ASSET_LIMITS.sourceBytes / 1024)} KB.`);
    return fromBytes(new TextEncoder().encode(text), "", "", input.themeColors);
  }

  const fetched = await fetchRemoteAsset(input.url, getExtraAssetHosts());
  if (!fetched.ok) return refuse("fetch-failed", fetched.message);
  const host = new URL(fetched.finalUrl).host;
  return fromBytes(fetched.bytes, lastSegment(fetched.finalUrl), `Imported from ${host}. Check the licence on the page the file came from.`, input.themeColors);
}
