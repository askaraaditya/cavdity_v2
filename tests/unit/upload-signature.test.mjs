import test from "node:test";
import assert from "node:assert/strict";
import { detectUploadKind, matchesDeclaredType, SIGNATURE_BYTES } from "../../src/lib/upload-signature.ts";

function bytes(...parts) {
  return Uint8Array.from(parts.flatMap((part) => (typeof part === "string" ? [...part].map((ch) => ch.charCodeAt(0)) : part)));
}

const JPEG = bytes([0xff, 0xd8, 0xff, 0xe0], "padding-padding");
const PNG = bytes([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], "padding");
const GIF = bytes("GIF89a", "padding-padding");
const WEBP = bytes("RIFF", [0x24, 0x00, 0x00, 0x00], "WEBPVP8 ");
const WEBM = bytes([0x1a, 0x45, 0xdf, 0xa3], "padding-padding");
const MP4 = bytes([0x00, 0x00, 0x00, 0x18], "ftypisom", [0x00, 0x00, 0x02, 0x00]);
const QUICKTIME_FTYP = bytes([0x00, 0x00, 0x00, 0x14], "ftypqt  ", [0x00, 0x00, 0x00, 0x00]);
const QUICKTIME_LEGACY = bytes([0x00, 0x00, 0x00, 0x08], "wide", [0x00, 0x00, 0x00, 0x00]);

test("each supported format is recognised from its first bytes", () => {
  assert.equal(detectUploadKind(JPEG), "jpeg");
  assert.equal(detectUploadKind(PNG), "png");
  assert.equal(detectUploadKind(GIF), "gif");
  assert.equal(detectUploadKind(WEBP), "webp");
  assert.equal(detectUploadKind(WEBM), "webm");
  assert.equal(detectUploadKind(MP4), "mp4");
  assert.equal(detectUploadKind(QUICKTIME_FTYP), "quicktime");
  assert.equal(detectUploadKind(QUICKTIME_LEGACY), "quicktime");
});

test("a file whose bytes match its declared type is accepted", () => {
  assert.equal(matchesDeclaredType("image/jpeg", JPEG), true);
  assert.equal(matchesDeclaredType("image/png", PNG), true);
  assert.equal(matchesDeclaredType("image/gif", GIF), true);
  assert.equal(matchesDeclaredType("image/webp", WEBP), true);
  assert.equal(matchesDeclaredType("video/webm", WEBM), true);
  assert.equal(matchesDeclaredType("video/mp4", MP4), true);
  assert.equal(matchesDeclaredType("video/quicktime", QUICKTIME_FTYP), true);
  assert.equal(matchesDeclaredType("video/quicktime", MP4), true);
});

test("a page, script or text file renamed to an image or video is refused", () => {
  for (const content of ["<!doctype html><html>", "<svg xmlns='http://www.w3.org/2000/svg'>", "#!/bin/sh\nrm -rf /", "<?php echo 1;", "MZ\x90\x00\x03", "plain text"]) {
    const body = bytes(content);
    for (const declared of ["image/jpeg", "image/png", "image/webp", "image/gif", "video/mp4", "video/webm", "video/quicktime"]) {
      assert.equal(matchesDeclaredType(declared, body), false, `${declared} for ${JSON.stringify(content)}`);
    }
  }
});

test("a real file declared as a different type is refused", () => {
  assert.equal(matchesDeclaredType("image/png", JPEG), false);
  assert.equal(matchesDeclaredType("image/jpeg", PNG), false);
  assert.equal(matchesDeclaredType("video/mp4", WEBM), false);
  assert.equal(matchesDeclaredType("video/mp4", QUICKTIME_FTYP), false);
  assert.equal(matchesDeclaredType("image/webp", bytes("RIFF", [0, 0, 0, 0], "WAVEfmt ")), false);
});

test("empty, short and unknown inputs never match", () => {
  assert.equal(detectUploadKind(new Uint8Array()), null);
  assert.equal(detectUploadKind(bytes([0xff, 0xd8])), null);
  assert.equal(matchesDeclaredType("image/jpeg", new Uint8Array()), false);
  assert.equal(matchesDeclaredType("image/svg+xml", JPEG), false);
  assert.equal(matchesDeclaredType("constructor", JPEG), false);
  assert.equal(matchesDeclaredType("__proto__", JPEG), false);
  assert.ok(SIGNATURE_BYTES >= 12);
});
