import { inflateSync } from "node:zlib";
import { ASSET_LIMITS } from "@/lib/assets/limits";
import type { SvgIssue } from "@/lib/assets/svg-tree";

/**
 * Checks a PNG and writes it out again without anything it does not need.
 *
 * The file is parsed chunk by chunk (length, type, data, CRC), every checksum is
 * verified, the image size is bounded, and the compressed pixel data is
 * inflated once, with a ceiling, to prove it is complete. The result is rebuilt
 * from the parts the picture needs (IHDR, PLTE, tRNS, IDAT, IEND). Text,
 * EXIF, colour-profile and unknown chunks are dropped, so a photo's GPS
 * position or an embedded comment never reaches the site.
 */

export type PngResult =
  | { ok: true; bytes: Uint8Array; info: PngInfo; issues: SvgIssue[] }
  | { ok: false; issues: SvgIssue[] };

export interface PngInfo {
  width: number;
  height: number;
  bitDepth: number;
  colorType: number;
  hasAlpha: boolean;
  interlaced: boolean;
  byteLength: number;
  /** Bytes removed (metadata and unknown chunks). */
  strippedBytes: number;
}

const SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] as const;
const MAX_CHUNKS = 4000;
/** Colour type to the bit depths the PNG specification allows for it. */
const DEPTHS: Readonly<Record<number, readonly number[]>> = { 0: [1, 2, 4, 8, 16], 2: [8, 16], 3: [1, 2, 4, 8], 4: [8, 16], 6: [8, 16] };
/** Samples per pixel for each colour type. */
const SAMPLES: Readonly<Record<number, number>> = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 };
/** Chunks written to the output, in the order the specification requires. */
const KEPT = new Set(["IHDR", "PLTE", "tRNS", "IDAT", "IEND"]);

const CRC_TABLE: Uint32Array = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

export function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of bytes) crc = (CRC_TABLE[(crc ^ byte) & 0xff] ?? 0) ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function fail(code: string, message: string): PngResult {
  return { ok: false, issues: [{ level: "error", code, message }] };
}

function readUint32(bytes: Uint8Array, offset: number): number {
  return (((bytes[offset] ?? 0) << 24) | ((bytes[offset + 1] ?? 0) << 16) | ((bytes[offset + 2] ?? 0) << 8) | (bytes[offset + 3] ?? 0)) >>> 0;
}

function writeUint32(value: number): Uint8Array {
  return new Uint8Array([(value >>> 24) & 0xff, (value >>> 16) & 0xff, (value >>> 8) & 0xff, value & 0xff]);
}

function typeOf(bytes: Uint8Array, offset: number): string {
  return String.fromCharCode(bytes[offset] ?? 0, bytes[offset + 1] ?? 0, bytes[offset + 2] ?? 0, bytes[offset + 3] ?? 0);
}

interface Chunk {
  type: string;
  data: Uint8Array;
}

/** Bytes per row of unfiltered pixel data (without the filter byte). */
function rowBytes(width: number, bitsPerPixel: number): number {
  return Math.ceil((width * bitsPerPixel) / 8);
}

/** The size of the inflated pixel data for a picture that is not interlaced. */
function expectedRawLength(width: number, height: number, bitsPerPixel: number): number {
  return height * (1 + rowBytes(width, bitsPerPixel));
}

/** Adam7 pass sizes: [columns, rows] for each of the seven passes. */
function adam7Length(width: number, height: number, bitsPerPixel: number): number {
  const passes: ReadonlyArray<readonly [number, number, number, number]> = [
    [0, 0, 8, 8], [4, 0, 8, 8], [0, 4, 4, 8], [2, 0, 4, 4], [0, 2, 2, 4], [1, 0, 2, 2], [0, 1, 1, 2],
  ];
  let total = 0;
  for (const [x0, y0, dx, dy] of passes) {
    const columns = Math.max(0, Math.ceil((width - x0) / dx));
    const rows = Math.max(0, Math.ceil((height - y0) / dy));
    if (columns > 0 && rows > 0) total += rows * (1 + rowBytes(columns, bitsPerPixel));
  }
  return total;
}

export function validatePng(input: Uint8Array): PngResult {
  if (input.length > ASSET_LIMITS.pngBytes) return fail("too-large", `The PNG is larger than ${Math.round(ASSET_LIMITS.pngBytes / 1024)} KB.`);
  if (input.length < 8 + 25 + 12 || SIGNATURE.some((byte, index) => input[index] !== byte)) return fail("not-png", "This is not a PNG file.");

  const chunks: Chunk[] = [];
  let offset = 8;
  while (offset < input.length) {
    if (chunks.length >= MAX_CHUNKS) return fail("too-many-chunks", "The PNG has too many chunks.");
    if (offset + 12 > input.length) return fail("truncated", "The PNG ends in the middle of a chunk.");
    const length = readUint32(input, offset);
    if (length > 0x7fffffff || offset + 12 + length > input.length) return fail("truncated", "A chunk is longer than the file.");
    const type = typeOf(input, offset + 4);
    if (!/^[A-Za-z]{4}$/.test(type)) return fail("bad-chunk", "A chunk has an invalid name.");
    const data = input.subarray(offset + 8, offset + 8 + length);
    const stored = readUint32(input, offset + 8 + length);
    const actual = crc32(input.subarray(offset + 4, offset + 8 + length));
    if (stored !== actual) return fail("bad-checksum", `The ${type} chunk fails its checksum, so the file is damaged.`);
    chunks.push({ type, data });
    offset += 12 + length;
    if (type === "IEND") break;
  }

  if (chunks[0]?.type !== "IHDR" || chunks[0].data.length !== 13) return fail("no-header", "The PNG does not start with a valid header.");
  const last = chunks[chunks.length - 1];
  if (last?.type !== "IEND" || last.data.length !== 0) return fail("no-end", "The PNG has no proper end.");
  if (offset !== input.length) return fail("trailing-data", "There is extra data after the end of the PNG.");

  const header = chunks[0].data;
  const width = readUint32(header, 0);
  const height = readUint32(header, 4);
  const bitDepth = header[8] ?? 0;
  const colorType = header[9] ?? 0;
  const compression = header[10] ?? 0;
  const filter = header[11] ?? 0;
  const interlace = header[12] ?? 0;
  if (width < 1 || height < 1) return fail("bad-size", "The PNG has no size.");
  if (width > ASSET_LIMITS.pngMaxSide || height > ASSET_LIMITS.pngMaxSide) {
    return fail("too-big", `The PNG is larger than ${ASSET_LIMITS.pngMaxSide} by ${ASSET_LIMITS.pngMaxSide} pixels. Resize it first.`);
  }
  if (!DEPTHS[colorType]?.includes(bitDepth)) return fail("bad-format", "The PNG uses a colour type and bit depth that do not go together.");
  if (compression !== 0 || filter !== 0 || (interlace !== 0 && interlace !== 1)) return fail("bad-format", "The PNG header uses a method that PNG does not define.");

  // Chunk rules: a critical chunk we do not know means we cannot judge the file.
  const body = chunks.slice(1, -1);
  for (const chunk of body) {
    const critical = chunk.type.charCodeAt(0) < 0x61;
    if (critical && !KEPT.has(chunk.type)) return fail("unknown-critical", `The PNG has a required chunk (${chunk.type}) this site does not understand.`);
  }
  const idat = body.filter((chunk) => chunk.type === "IDAT");
  if (idat.length === 0) return fail("no-data", "The PNG has no picture data.");
  const firstData = body.findIndex((chunk) => chunk.type === "IDAT");
  const lastData = body.length - 1 - [...body].reverse().findIndex((chunk) => chunk.type === "IDAT");
  if (body.slice(firstData, lastData + 1).some((chunk) => chunk.type !== "IDAT")) return fail("bad-order", "The picture data of the PNG is split up by other chunks.");
  const plte = body.filter((chunk) => chunk.type === "PLTE");
  if (plte.length > 1) return fail("bad-palette", "The PNG has more than one palette.");
  if (colorType === 3) {
    const palette = plte[0];
    if (!palette || palette.data.length === 0 || palette.data.length % 3 !== 0 || palette.data.length > 3 * 256) return fail("bad-palette", "The PNG needs a valid palette and has none.");
    if (body.indexOf(palette) > firstData) return fail("bad-order", "The palette comes after the picture data.");
  } else if (colorType === 0 || colorType === 4) {
    if (plte.length > 0) return fail("bad-palette", "A grey PNG cannot have a palette.");
  }
  const transparency = body.filter((chunk) => chunk.type === "tRNS");
  if (transparency.length > 1 || (transparency[0] && (colorType === 4 || colorType === 6))) return fail("bad-transparency", "The PNG has an invalid transparency chunk.");

  // The picture data must be complete: inflate it once, with a ceiling.
  const bitsPerPixel = bitDepth * (SAMPLES[colorType] ?? 1);
  const expected = interlace === 1 ? adam7Length(width, height, bitsPerPixel) : expectedRawLength(width, height, bitsPerPixel);
  const compressed = new Uint8Array(idat.reduce((sum, chunk) => sum + chunk.data.length, 0));
  let cursor = 0;
  for (const chunk of idat) {
    compressed.set(chunk.data, cursor);
    cursor += chunk.data.length;
  }
  let inflated: Uint8Array;
  try {
    inflated = inflateSync(compressed, { maxOutputLength: expected + 1 });
  } catch {
    return fail("bad-data", "The picture data of the PNG is damaged or larger than its header says.");
  }
  if (inflated.length !== expected) return fail("bad-data", "The picture data does not match the size in the header.");

  // Rebuild from the parts that matter.
  const keep = chunks.filter((chunk) => KEPT.has(chunk.type));
  const parts: Uint8Array[] = [new Uint8Array(SIGNATURE)];
  for (const chunk of keep) {
    const type = new Uint8Array([...chunk.type].map((letter) => letter.charCodeAt(0)));
    const crcInput = new Uint8Array(4 + chunk.data.length);
    crcInput.set(type, 0);
    crcInput.set(chunk.data, 4);
    parts.push(writeUint32(chunk.data.length), crcInput, writeUint32(crc32(crcInput)));
  }
  const total = parts.reduce((sum, part) => sum + part.length, 0);
  const bytes = new Uint8Array(total);
  let at = 0;
  for (const part of parts) {
    bytes.set(part, at);
    at += part.length;
  }

  const strippedBytes = input.length - bytes.length;
  const issues: SvgIssue[] = [];
  if (strippedBytes > 0) issues.push({ level: "warning", code: "metadata-removed", message: `Removed ${strippedBytes} bytes of metadata (text, EXIF, colour profile) from the PNG.` });
  return {
    ok: true,
    bytes,
    info: {
      width,
      height,
      bitDepth,
      colorType,
      hasAlpha: colorType === 4 || colorType === 6 || transparency.length > 0,
      interlaced: interlace === 1,
      byteLength: bytes.length,
      strippedBytes,
    },
    issues,
  };
}
