/**
 * Safety checks for the rest of the asset pipeline: the React and Vue reader
 * (source-extract.ts), the PNG validator (png.ts), the address guard
 * (remote.ts) and icon references (icon-ref.ts).
 * Run it with: npm run check:assets
 *
 * The component files below are only ever read as text. If the reader ever ran
 * one, the marker file written by the "run me" payloads would appear and the
 * check would fail. Nothing here touches the network or the database.
 */
import { existsSync, rmSync } from "node:fs";
import { deflateSync } from "node:zlib";
import { extractSvgSource } from "@/lib/assets/source-extract";
import { sanitizeSvg } from "@/lib/assets/svg-sanitize";
import { crc32, validatePng } from "@/lib/assets/png";
import { fetchRemoteAsset, isPublicAddress, validateRemoteUrl, type RemoteDeps } from "@/lib/assets/remote";
import { autoBrandFor, autoGlyphFor, autoSkillGlyphFor, formatIconRef, isValidIconRefInput, parseIconRef } from "@/lib/assets/icon-ref";
import { renderSvgTree } from "@/lib/assets/svg-react";
import { renderToStaticMarkup } from "react-dom/server";

let pass = 0;
let fail = 0;
function check(name: string, ok: boolean, detail = ""): void {
  if (ok) pass += 1;
  else {
    fail += 1;
    console.log("FAIL", name, detail);
  }
}

const MARKER = "/tmp/asset-reader-ran-code.marker";
rmSync(MARKER, { force: true });

/** Reads a component and sanitises what came out, like the admin upload does. */
function pipeline(text: string, fileName: string) {
  const extracted = extractSvgSource(text, fileName);
  if (!extracted.ok) return { stage: "extract" as const, ok: false as const, issues: extracted.issues };
  const clean = sanitizeSvg(extracted.svg);
  return { stage: "sanitize" as const, ...clean, notes: extracted.notes };
}

// ---- React components ----------------------------------------------------------
{
  const jsx = `
import React from "react";
export default function Chip(props) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" className="chip" {...props}>
      <g strokeLinejoin="round">
        {/* a comment */}
        <path d="M4 4h16v16H4z" fill="none" />
        <circle cx={12} cy="12" r={3} style={{ strokeWidth: 1.5 }} />
      </g>
    </svg>
  );
}`;
  const r = pipeline(jsx, "Chip.jsx");
  check("jsx: accepted", r.ok, JSON.stringify(r.issues));
  if (r.ok) {
    check("jsx: camelCase becomes kebab-case", r.markup.includes('stroke-width="2"') && r.markup.includes('stroke-linecap="round"') && r.markup.includes('stroke-linejoin="round"'), r.markup);
    check("jsx: numeric expressions kept", r.markup.includes('cx="12"') && r.markup.includes('r="3"'), r.markup);
    check("jsx: style object kept", r.markup.includes('stroke-width="1.5"'), r.markup);
    check("jsx: spread props are noted, not run", r.notes.some((n) => n.code === "spread-ignored"));
    check("jsx: result is themeable", r.info.themeable);
  }
}
{
  const tsx = `
type Props = { size?: number; color?: string };
export const Icon = ({ size = 24, color = "red" }: Props) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <>
      <path d="M0 0h10v10H0z" />
      {size > 10 && <path d="M12 12h10v10H12z" />}
      {[1, 2].map((n) => <rect key={n} width="2" height="2" />)}
    </>
  </svg>
);`;
  const r = pipeline(tsx, "Icon.tsx");
  check("tsx: accepted", r.ok, JSON.stringify(r.issues));
  if (r.ok) {
    check("tsx: runtime-only parts dropped with a warning", r.notes.some((n) => n.code === "computed-child") && r.notes.some((n) => n.code === "computed-attribute"), JSON.stringify(r.notes));
    check("tsx: the literal path survives, the conditional one does not", (r.markup.match(/<path /g) ?? []).length === 1, r.markup);
    check("tsx: a computed fill is not guessed", !r.markup.includes('fill="red"'), r.markup);
  }
}
for (const [name, source, file] of [
  ["onClick prop", `const A = () => <svg viewBox="0 0 8 8"><path d="M0 0h8v8z" onClick={() => alert(1)} /></svg>;`, "A.jsx"],
  ["onLoad on svg", `const A = () => <svg viewBox="0 0 8 8" onLoad="x()"><path d="M0 0h8v8z" /></svg>;`, "A.jsx"],
  ["dangerouslySetInnerHTML", `const A = () => <svg viewBox="0 0 8 8" dangerouslySetInnerHTML={{ __html: "<script>alert(1)</script>" }} />;`, "A.jsx"],
  ["script element", `const A = () => <svg viewBox="0 0 8 8"><script>{"alert(1)"}</script><path d="M0 0h8v8z" /></svg>;`, "A.jsx"],
  ["foreignObject", `const A = () => <svg viewBox="0 0 8 8"><foreignObject><div /></foreignObject><path d="M0 0h8v8z" /></svg>;`, "A.jsx"],
  ["javascript href", `const A = () => <svg viewBox="0 0 8 8"><use xlinkHref="javascript:alert(1)" /></svg>;`, "A.jsx"],
  ["external image", `const A = () => <svg viewBox="0 0 8 8"><image href="https://evil.test/a.png" /><path d="M0 0h8v8z" /></svg>;`, "A.jsx"],
  ["vue @click", `<template><svg viewBox="0 0 8 8"><path d="M0 0h8v8z" @click="go" /></svg></template>`, "A.vue"],
  ["vue v-on", `<template><svg viewBox="0 0 8 8"><path d="M0 0h8v8z" v-on:mouseover="go()" /></svg></template>`, "A.vue"],
  ["vue v-html", `<template><svg viewBox="0 0 8 8" v-html="raw"></svg></template>`, "A.vue"],
  ["vue style url", `<template><svg viewBox="0 0 8 8"><path d="M0 0h8v8z" style="fill:url(https://evil.test/x)" /></svg></template>`, "A.vue"],
  ["no svg at all", `export const x = 1;`, "A.jsx"],
  ["unclosed", `const A = () => <svg viewBox="0 0 8 8"><path d="M0 0h8v8z" >;`, "A.jsx"],
  ["mismatched tag", `const A = () => <svg viewBox="0 0 8 8"><g><path d="M0 0h8v8z" /></path></g></svg>;`, "A.jsx"],
] as const) {
  const r = pipeline(source, file);
  check(`rejected: ${name}`, !r.ok, r.ok ? r.markup : "");
}

// Code in the file must never run: these would create the marker file if anything evaluated them.
{
  const evil = `
import { writeFileSync } from "node:fs";
writeFileSync("${MARKER}", "ran");
process.exit(7);
export default () => <svg viewBox="0 0 8 8"><path d="M0 0h8v8z" />{(() => { writeFileSync("${MARKER}", "ran"); return null; })()}</svg>;`;
  const r = pipeline(evil, "Evil.jsx");
  check("code in the component is never executed", !existsSync(MARKER) && r.ok, existsSync(MARKER) ? "MARKER WRITTEN" : JSON.stringify(r.issues));
}

// ---- Vue components -------------------------------------------------------------
{
  const vue = `
<script setup>
import { ref } from "vue";
const color = ref("red");
</script>
<template>
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" :class="cls">
    <!-- note -->
    <path d="M4 4h16v16H4z" v-if="show" />
    <circle cx="12" cy="12" r="3" :fill="color" />
    <text x="1" y="9">{{ label }}</text>
  </svg>
</template>
<style scoped>svg { color: red }</style>`;
  const r = pipeline(vue, "Chip.vue");
  check("vue: accepted", r.ok, JSON.stringify(r.issues));
  if (r.ok) {
    check("vue: bound attributes dropped with a warning", r.notes.some((n) => n.code === "computed-attribute"), JSON.stringify(r.notes));
    check("vue: static attributes kept", r.markup.includes('stroke-width="2"') && r.markup.includes('viewBox="0 0 24 24"'), r.markup);
    check("vue: script and style blocks are not read", !r.markup.includes("ref(") && !r.markup.includes("scoped"), r.markup);
  }
}
{
  const plain = '<svg viewBox="0 0 8 8"><path d="M0 0h8v8z"/></svg>';
  const r = extractSvgSource(plain, "x.svg");
  check("svg input passes through untouched", r.ok && r.svg === plain && r.syntax === "svg");
  const sniffed = extractSvgSource(plain);
  check("syntax is detected without a file name", sniffed.ok && sniffed.syntax === "svg");
}
{
  const started = Date.now();
  const hostile = ["<svg".repeat(10000), "<svg " + 'a="1" '.repeat(5000), "<svg>" + "{".repeat(100000), "<svg>" + "<g>".repeat(5000), "<svg>{" + '"'.repeat(5000), "<svg " + "{...a}".repeat(5000) + ">"];
  for (const [index, sample] of hostile.entries()) {
    try {
      const r = extractSvgSource(sample, "x.jsx");
      check(`hostile jsx #${index} returns`, typeof r.ok === "boolean");
    } catch (error) {
      check(`hostile jsx #${index} does not throw`, false, String(error));
    }
  }
  check("hostile jsx finishes quickly", Date.now() - started < 4000, `${Date.now() - started} ms`);
}

// ---- PNG -----------------------------------------------------------------------------
function chunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const view = new DataView(out.buffer);
  view.setUint32(0, data.length);
  for (let i = 0; i < 4; i += 1) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  view.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)));
  return out;
}
function png(options: { width?: number; height?: number; colorType?: number; bitDepth?: number; interlace?: number; extra?: Array<[string, Uint8Array]>; raw?: Uint8Array; palette?: boolean; skipIend?: boolean } = {}): Uint8Array {
  const width = options.width ?? 2;
  const height = options.height ?? 2;
  const colorType = options.colorType ?? 6;
  const bitDepth = options.bitDepth ?? 8;
  const header = new Uint8Array(13);
  const view = new DataView(header.buffer);
  view.setUint32(0, width);
  view.setUint32(4, height);
  header[8] = bitDepth;
  header[9] = colorType;
  header[12] = options.interlace ?? 0;
  const samples = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[colorType] ?? 4;
  const rowLength = 1 + Math.ceil((width * bitDepth * samples) / 8);
  const raw = options.raw ?? new Uint8Array(rowLength * height);
  const parts: Uint8Array[] = [new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk("IHDR", header)];
  if (options.palette) parts.push(chunk("PLTE", new Uint8Array([255, 0, 0, 0, 255, 0])));
  for (const [type, data] of options.extra ?? []) parts.push(chunk(type, data));
  parts.push(chunk("IDAT", deflateSync(raw)));
  if (!options.skipIend) parts.push(chunk("IEND", new Uint8Array(0)));
  const total = parts.reduce((sum, part) => sum + part.length, 0);
  const out = new Uint8Array(total);
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.length;
  }
  return out;
}
const text = (value: string) => new TextEncoder().encode(value);

{
  const good = validatePng(png());
  check("png: valid file accepted", good.ok, JSON.stringify(good.ok ? "" : good.issues));
  if (good.ok) check("png: size and alpha reported", good.info.width === 2 && good.info.height === 2 && good.info.hasAlpha);
  const again = good.ok ? validatePng(good.bytes) : good;
  check("png: output validates again and is identical", again.ok && good.ok && again.bytes.length === good.bytes.length);
  const meta = validatePng(png({ extra: [["tEXt", text("Comment\0hello")], ["eXIf", text("GPS 51.5N 0.1W")], ["iCCP", text("profile")], ["zzZz", text("private ancillary")]] }));
  check("png: metadata chunks are stripped", meta.ok && meta.info.strippedBytes > 0 && !new TextDecoder("latin1").decode(meta.bytes).includes("GPS"), meta.ok ? "" : JSON.stringify(meta.issues));
  const indexed = validatePng(png({ colorType: 3, bitDepth: 8, palette: true }));
  check("png: indexed with palette accepted", indexed.ok, indexed.ok ? "" : JSON.stringify(indexed.issues));
  const trns = validatePng(png({ colorType: 0, bitDepth: 8, extra: [["tRNS", new Uint8Array([0, 7])]] }));
  check("png: tRNS kept and counted as alpha", trns.ok && trns.info.hasAlpha);
  const adam = validatePng(png({ width: 3, height: 3, interlace: 1, raw: new Uint8Array(1 + 4 + 1 + 4 + 1 + 4 + 1 + 4 + 2 * (1 + 4) + 1) }));
  check("png: interlaced size is checked against the header", !adam.ok);
}
{
  const good = png();
  const bad = (name: string, bytes: Uint8Array, code?: string) => {
    const r = validatePng(bytes);
    check(`png rejected: ${name}`, !r.ok && (code === undefined || r.issues[0]?.code === code), r.ok ? "accepted" : r.issues[0]?.code);
  };
  bad("empty", new Uint8Array(0), "not-png");
  bad("text file", text("hello, this is not a png file at all, just words"), "not-png");
  bad("svg named .png", text('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><script>alert(1)</script></svg>'), "not-png");
  bad("truncated", good.subarray(0, good.length - 7));
  bad("no IEND", png({ skipIend: true }));
  const flipped = good.slice();
  flipped[good.length - 20] = (flipped[good.length - 20] ?? 0) ^ 0xff;
  bad("flipped byte", flipped, "bad-checksum");
  const trailing = new Uint8Array(good.length + 4);
  trailing.set(good);
  trailing.set(text("junk"), good.length);
  bad("trailing data", trailing, "trailing-data");
  bad("5000 pixels wide", png({ width: 5000, height: 1, raw: new Uint8Array(1 + 5000 * 4) }), "too-big");
  bad("zero width", png({ width: 0, height: 1 }));
  bad("bad depth for colour type", png({ colorType: 2, bitDepth: 4 }), "bad-format");
  bad("indexed without palette", png({ colorType: 3, bitDepth: 8 }), "bad-palette");
  bad("unknown critical chunk", png({ extra: [["ABCD", text("x")]] }), "unknown-critical");
  bad("pixel data too short for the size", png({ raw: new Uint8Array(5) }), "bad-data");
  bad("pixel data much larger than the header says (zip bomb)", png({ width: 2, height: 2, raw: new Uint8Array(5_000_000) }), "bad-data");
  bad("over the byte limit", new Uint8Array(600 * 1024));
}

// ---- icon references -----------------------------------------------------------------------
check("ref: glyph", parseIconRef("glyph:microcontroller")?.kind === "glyph");
check("ref: brand", parseIconRef("brand:react")?.kind === "brand");
check("ref: asset", parseIconRef("asset:my-sensor-2")?.kind === "asset");
for (const value of ["glyph:nope", "brand:nope", "asset:", "asset:Has Caps", "asset:../../etc/passwd", "asset:a--b", "asset:-a", "javascript:alert(1)", "glyph:__proto__", "brand:constructor", "x".repeat(200), "<svg>", "asset:a b", "glyph:circuit-board\n"]) {
  check(`ref rejected: ${JSON.stringify(value).slice(0, 40)}`, parseIconRef(value) === null);
}
check("ref: empty means automatic", isValidIconRefInput("") && !isValidIconRefInput("junk"));
check("ref: format round trip", formatIconRef({ kind: "asset", slug: "x-1" }) === "asset:x-1" && formatIconRef({ kind: "glyph", name: "plc" }) === "glyph:plc");
for (const [name, expected] of [["React", "react"], ["Next.js", "nextjs"], ["Node.js", "nodejs"], ["HTML5 & CSS3", "html5"], ["JavaScript (ES2024)", "javascript"], ["Tailwind CSS", "tailwindcss"], ["PostgreSQL", "postgresql"], [".NET", "dotnet"], ["C++", "cplusplus"], ["Vue.js", "vuejs"], ["TypeScript", "typescript"], ["Docker", "docker"]] as const) {
  check(`auto brand: ${name}`, autoBrandFor(name) === expected, String(autoBrandFor(name)));
}
for (const name of ["REST API Design", "Soldering", "Public speaking", "toString", "constructor", "__proto__", "Go to market", "Objective-C", "C#", "Express delivery"]) {
  check(`auto brand: ${name} has none`, autoBrandFor(name) === null, String(autoBrandFor(name)));
}
for (const [title, expected] of [["Frontend Engineering", "code-editor"], ["Backend & APIs", "server"], ["Systems & Embedded", "microcontroller"], ["Design & Visual Systems", "graphic-design"], ["Cooking", null]] as const) {
  check(`auto glyph: ${title}`, autoGlyphFor(title) === expected, String(autoGlyphFor(title)));
}

for (const [name, expected] of [["REST API Design", "api"], ["PLC Programming", "plc"], ["IoT & Instrumentation", "sensor"], ["CI/CD", "automation"], ["Design Systems", "layers"], ["Brand Identity", "pen-tool"], ["Cooking", null], ["Public speaking", null]] as const) {
  check(`auto skill glyph: ${name}`, autoSkillGlyphFor(name) === expected, String(autoSkillGlyphFor(name)));
}

// ---- addresses ---------------------------------------------------------------------------------
for (const address of ["8.8.8.8", "1.1.1.1", "93.184.216.34", "2606:4700:4700::1111"]) check(`public: ${address}`, isPublicAddress(address));
for (const address of ["127.0.0.1", "10.0.0.5", "172.16.0.1", "172.31.255.255", "192.168.1.1", "169.254.169.254", "100.64.0.1", "0.0.0.0", "224.0.0.1", "255.255.255.255", "198.18.0.1", "::1", "::", "fe80::1", "fc00::1", "fd12:3456::1", "ff02::1", "::ffff:127.0.0.1", "::ffff:10.1.2.3", "2001:db8::1", "64:ff9b::7f00:1", "2002:7f00:1::1", "999.1.1.1", "not-an-ip", ""]) {
  check(`not public: ${address || "(empty)"}`, !isPublicAddress(address));
}
for (const url of ["http://svgl.app/a.svg", "https://user:pass@svgl.app/a.svg", "https://svgl.app:8443/a.svg", "https://127.0.0.1/a.svg", "https://[::1]/a.svg", "https://169.254.169.254/latest/meta-data", "https://evil.test/a.svg", "https://svgl.app.evil.test/a.svg", "https://evilsvgl.app/a.svg", "file:///etc/passwd", "ftp://svgl.app/a.svg", "javascript:alert(1)", "//svgl.app/a.svg", "svgl.app/a.svg", "", "https://localhost/a.svg", "https://2130706433/a.svg"]) {
  check(`address rejected: ${url || "(empty)"}`, !validateRemoteUrl(url).ok);
}
check("address accepted: listed host", validateRemoteUrl("https://svgl.app/library/react.svg").ok);
check("address accepted: owner's host", validateRemoteUrl("https://assets.example.org/a.svg", ["assets.example.org"]).ok);
check("address rejected: owner's host not given", !validateRemoteUrl("https://assets.example.org/a.svg").ok);

interface Reply {
  status: number;
  headers?: Record<string, string>;
  body?: Uint8Array[];
}
function deps(table: Record<string, string[]>, script: (url: URL) => Reply): RemoteDeps & { calls: string[] } {
  const calls: string[] = [];
  return {
    calls,
    async resolve(host) {
      const list = table[host];
      if (!list) throw new Error("no such host");
      return list.map((address) => ({ address, family: address.includes(":") ? (6 as const) : (4 as const) }));
    },
    async get(url, pinned) {
      calls.push(`${url.hostname}@${pinned.address}`);
      const reply = script(url);
      const parts = reply.body ?? [];
      return {
        status: reply.status,
        headers: reply.headers ?? {},
        body: (async function* () {
          for (const part of parts) yield part;
        })(),
      };
    },
  };
}
const SVG_BYTES = text('<svg viewBox="0 0 8 8"><path d="M0 0h8v8z"/></svg>');
void (async () => {
  const ok = deps({ "svgl.app": ["93.184.216.34"] }, () => ({ status: 200, headers: { "content-type": "image/svg+xml; charset=utf-8" }, body: [SVG_BYTES] }));
  const good = await fetchRemoteAsset("https://svgl.app/library/x.svg", [], ok);
  check("fetch: public host works and is pinned to the checked address", good.ok && ok.calls[0] === "svgl.app@93.184.216.34", JSON.stringify(good));

  const priv = deps({ "svgl.app": ["10.0.0.7"] }, () => ({ status: 200, headers: { "content-type": "image/svg+xml" }, body: [SVG_BYTES] }));
  const blocked = await fetchRemoteAsset("https://svgl.app/x.svg", [], priv);
  check("fetch: a name that resolves to a private address is not contacted", !blocked.ok && priv.calls.length === 0);

  const mixed = deps({ "svgl.app": ["93.184.216.34", "127.0.0.1"] }, () => ({ status: 200, headers: { "content-type": "image/svg+xml" }, body: [SVG_BYTES] }));
  const mixedResult = await fetchRemoteAsset("https://svgl.app/x.svg", [], mixed);
  check("fetch: one private address among public ones blocks the host", !mixedResult.ok && mixed.calls.length === 0);

  const meta = deps({ "svgl.app": ["93.184.216.34"] }, (url): Reply => (url.hostname === "svgl.app" ? { status: 302, headers: { location: "https://169.254.169.254/latest/meta-data" } } : { status: 200 }));
  const toMeta = await fetchRemoteAsset("https://svgl.app/x.svg", [], meta);
  check("fetch: a redirect to the cloud metadata address is refused", !toMeta.ok && meta.calls.length === 1, JSON.stringify(toMeta));

  const away = deps({ "svgl.app": ["93.184.216.34"], "evil.test": ["93.184.216.35"] }, (url): Reply => (url.hostname === "svgl.app" ? { status: 301, headers: { location: "https://evil.test/a.svg" } } : { status: 200, headers: { "content-type": "image/svg+xml" }, body: [SVG_BYTES] }));
  const toEvil = await fetchRemoteAsset("https://svgl.app/x.svg", [], away);
  check("fetch: a redirect to a host that is not listed is refused", !toEvil.ok && away.calls.length === 1);

  const downgrade = deps({ "svgl.app": ["93.184.216.34"] }, () => ({ status: 302, headers: { location: "http://svgl.app/a.svg" } }));
  check("fetch: a redirect to http is refused", !(await fetchRemoteAsset("https://svgl.app/x.svg", [], downgrade)).ok);

  const loop = deps({ "svgl.app": ["93.184.216.34"] }, () => ({ status: 302, headers: { location: "https://svgl.app/again.svg" } }));
  const looped = await fetchRemoteAsset("https://svgl.app/x.svg", [], loop);
  check("fetch: a redirect loop stops", !looped.ok && loop.calls.length <= 4, String(loop.calls.length));

  const html = deps({ "svgl.app": ["93.184.216.34"] }, () => ({ status: 200, headers: { "content-type": "text/html" }, body: [text("<html></html>")] }));
  check("fetch: an HTML page is refused", !(await fetchRemoteAsset("https://svgl.app/x", [], html)).ok);

  const notFound = deps({ "svgl.app": ["93.184.216.34"] }, () => ({ status: 404, headers: { "content-type": "image/svg+xml" } }));
  check("fetch: a 404 is refused", !(await fetchRemoteAsset("https://svgl.app/x.svg", [], notFound)).ok);

  const huge = deps({ "svgl.app": ["93.184.216.34"] }, () => ({ status: 200, headers: { "content-type": "image/svg+xml" }, body: [new Uint8Array(400 * 1024), new Uint8Array(400 * 1024)] }));
  check("fetch: a body over the limit is cut off", !(await fetchRemoteAsset("https://svgl.app/x.svg", [], huge)).ok);

  const lying = deps({ "svgl.app": ["93.184.216.34"] }, () => ({ status: 200, headers: { "content-type": "image/svg+xml", "content-length": "99999999" }, body: [SVG_BYTES] }));
  check("fetch: a declared size over the limit is refused up front", !(await fetchRemoteAsset("https://svgl.app/x.svg", [], lying)).ok);

  const empty = deps({ "svgl.app": ["93.184.216.34"] }, () => ({ status: 200, headers: { "content-type": "image/svg+xml" }, body: [] }));
  check("fetch: an empty body is refused", !(await fetchRemoteAsset("https://svgl.app/x.svg", [], empty)).ok);

  const gone = deps({}, () => ({ status: 200 }));
  check("fetch: an unknown host fails cleanly", !(await fetchRemoteAsset("https://svgl.app/x.svg", [], gone)).ok);

  // ---- rendering ----------------------------------------------------------------------------------
  const art = sanitizeSvg('<svg viewBox="0 0 24 24"><defs><linearGradient id="g"><stop offset="0" stop-color="#fff"/></linearGradient></defs><rect width="20" height="20" fill="url(#g)" stroke-width="2"/><text x="1" y="9">a &lt;b&gt; &amp; c</text></svg>');
  check("render: sanitises", art.ok);
  if (art.ok) {
    const one = renderToStaticMarkup(renderSvgTree(art.tree, { idPrefix: "a1", size: 32, label: "Chip" }) as React.ReactElement);
    const two = renderToStaticMarkup(renderSvgTree(art.tree, { idPrefix: "b2", size: 16 }) as React.ReactElement);
    check("render: ids are prefixed in both the id and the reference", one.includes('id="a1-g"') && one.includes("url(#a1-g)") && two.includes('id="b2-g"') && two.includes("url(#b2-g)"), one);
    check("render: two copies share no id", !two.includes("a1-"));
    check("render: camelCase props, size, label", one.includes('stroke-width="2"') && one.includes('width="32"') && one.includes('aria-label="Chip"') && one.includes('role="img"'), one);
    check("render: decorative picture is hidden from screen readers", two.includes('aria-hidden="true"') && !two.includes("aria-label"));
    check("render: text is escaped", one.includes("a &lt;b&gt; &amp; c"), one);
    check("render: no script, no handler, no foreign markup", !/<script|on\w+=|<foreignObject/i.test(one));
  }

  console.log(`${pass} passed, ${fail} failed`);
  process.exit(fail === 0 ? 0 : 1);
})();
