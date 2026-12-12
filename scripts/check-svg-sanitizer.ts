/**
 * Safety check for the SVG sanitiser (src/lib/assets/svg-sanitize.ts).
 * Run it with: npm run check:svg
 *
 * It feeds the sanitiser hostile files (scripts, event handlers, outside
 * references, entity bombs, malformed XML) and valid ones, and fails if a
 * hostile file is accepted with its danger intact, if a valid file loses
 * its meaning, if cleaning twice changes the result, or if any input makes
 * the sanitiser throw or run slowly. Nothing here touches the network or the
 * database.
 */
import { sanitizeSvg } from "@/lib/assets/svg-sanitize";

const OPEN = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">';
const wrap = (inner: string, open = OPEN) => `${open}${inner}</svg>`;
const SHAPE = '<path d="M0 0L10 10"/>';
const BS = String.fromCharCode(92);
const NUL = String.fromCharCode(0);
const ZWSP = String.fromCharCode(0x200b);

let pass = 0;
let fail = 0;
function check(name: string, ok: boolean, detail = ""): void {
  if (ok) pass += 1;
  else {
    fail += 1;
    console.log("FAIL", name, detail);
  }
}
function rejects(name: string, source: string, code?: string): void {
  const result = sanitizeSvg(source);
  const codes = result.issues.map((issue) => issue.code);
  check(`reject: ${name}`, !result.ok && (code === undefined || codes.includes(code)), JSON.stringify(codes));
}
/** Accepted, and the output holds none of the dangerous words. */
function cleans(name: string, source: string, banned: RegExp[]): void {
  const result = sanitizeSvg(source);
  if (!result.ok) {
    check(`clean: ${name}`, true); // rejecting is also safe
    return;
  }
  const leaked = banned.filter((pattern) => pattern.test(result.markup));
  check(`clean: ${name}`, leaked.length === 0, result.markup);
}

// ---- must be rejected -------------------------------------------------
rejects("script element", wrap(`<script>alert(1)</script>${SHAPE}`), "blocked-element");
rejects("script, upper case", wrap(`<SCRIPT>alert(1)</SCRIPT>${SHAPE}`), "blocked-element");
rejects("script, prefixed", wrap(`<svg:script>alert(1)</svg:script>${SHAPE}`), "blocked-element");
rejects("script, other prefix", wrap(`<x:script>alert(1)</x:script>${SHAPE}`), "blocked-element");
rejects("foreignObject", wrap(`<foreignObject><body onload="x()"/></foreignObject>${SHAPE}`), "blocked-element");
rejects("iframe", wrap(`<iframe src="https://evil.test"/>${SHAPE}`), "blocked-element");
rejects("object", wrap(`<object data="x"/>${SHAPE}`), "blocked-element");
rejects("embed", wrap(`<embed src="x"/>${SHAPE}`), "blocked-element");
rejects("link", wrap(`<link href="https://evil.test/a.css"/>${SHAPE}`), "blocked-element");
rejects("style element", wrap(`<style>path{fill:url(https://evil.test)}</style>${SHAPE}`), "blocked-element");
rejects("image element", wrap(`<image href="https://evil.test/a.png"/>${SHAPE}`), "blocked-element");
rejects("anchor", wrap(`<a href="javascript:alert(1)">${SHAPE}</a>`), "blocked-element");
rejects("animate", wrap(`<path d="M0 0"><animate attributeName="href" values="javascript:alert(1)"/></path>`), "blocked-element");
rejects("set", wrap(`<path d="M0 0"><set attributeName="onmouseover" to="alert(1)"/></path>`), "blocked-element");
rejects("animateTransform", wrap(`<path d="M0 0"><animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="1s"/></path>`), "blocked-element");
rejects("feImage", wrap(`<filter><feImage href="https://evil.test/x"/></filter>${SHAPE}`), "blocked-element");
rejects("handler element", wrap(`<handler>alert(1)</handler>${SHAPE}`), "blocked-element");

rejects("onload on svg", wrap(SHAPE, '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" onload="alert(1)">'), "event-handler");
rejects("onclick on path", wrap('<path d="M0 0" onclick="alert(1)"/>'), "event-handler");
rejects("onmouseover upper case", wrap('<path d="M0 0" ONMOUSEOVER="alert(1)"/>'), "event-handler");
rejects("onfocus with prefix", wrap('<path d="M0 0" x:onfocus="alert(1)"/>'), "event-handler");
rejects("onbegin", wrap('<path d="M0 0" onbegin="alert(1)"/>'), "event-handler");

rejects("javascript: in href on use", wrap('<use href="javascript:alert(1)"/>'));
rejects("javascript: in xlink:href", wrap('<use xlink:href="javascript:alert(1)"/>'));
rejects("javascript: with newline", wrap('<use href="java&#10;script:alert(1)"/>'));
rejects("javascript: with tab", wrap('<use href="java&#9;script:alert(1)"/>'));
rejects("javascript: with zero-width space", wrap(`<use href="java${ZWSP}script:alert(1)"/>`));
rejects("javascript: entity-encoded", wrap('<use href="&#106;avascript:alert(1)"/>'));
rejects("javascript: upper case", wrap('<use href="JAVASCRIPT:alert(1)"/>'));
rejects("vbscript:", wrap('<use href="vbscript:msgbox(1)"/>'));
rejects("data: url on use", wrap('<use href="data:image/svg+xml;base64,PHN2Zz48L3N2Zz4="/>'));
rejects("data: inside fill url()", wrap('<path d="M0 0" fill="url(data:image/png;base64,AAAA)"/>'));
rejects("external use", wrap('<use href="https://evil.test/a.svg#x"/>'));
rejects("external use, relative file", wrap('<use href="other.svg#x"/>'));
rejects("external url() in fill", wrap('<path d="M0 0" fill="url(https://evil.test/p.svg#a)"/>'), "external-reference");
rejects("external url() in style", wrap('<path d="M0 0" style="fill:url(https://evil.test/p.svg#a)"/>'), "external-reference");
rejects("external url() in clip-path", wrap('<path d="M0 0" clip-path="url(//evil.test/c.svg#a)"/>'), "external-reference");
rejects("css expression", wrap('<path d="M0 0" style="width:expression(alert(1))"/>'), "unsafe-value");
rejects("css @import", wrap('<path d="M0 0" style="@import url(x)"/>'));
rejects("css behavior", wrap('<path d="M0 0" style="behavior:url(x.htc)"/>'));
rejects("-moz-binding", wrap('<path d="M0 0" style="-moz-binding:url(x)"/>'));
rejects("backslash escape in style", wrap(`<path d="M0 0" style="fill:${BS}75rl(x)"/>`), "unsafe-value");

rejects("DOCTYPE", `<!DOCTYPE svg>${wrap(SHAPE)}`, "doctype");
rejects("entity declaration", `<!DOCTYPE svg [<!ENTITY a "aaaa">]>${wrap(SHAPE)}`, "doctype");
rejects("billion laughs", `<?xml version="1.0"?><!DOCTYPE lolz [<!ENTITY lol "lol"><!ENTITY lol2 "&lol;&lol;&lol;&lol;">]><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><text>&lol2;</text></svg>`, "doctype");
rejects("external entity", `<!DOCTYPE svg [<!ENTITY xxe SYSTEM "file:///etc/passwd">]>${wrap('<text>&xxe;</text>')}`, "doctype");
rejects("undeclared entity", wrap('<text>&nbsp;</text>' + SHAPE), "unknown-entity");
rejects("stray ampersand", wrap('<text>a & b</text>' + SHAPE), "bad-entity");
rejects("CDATA", wrap(`<text><![CDATA[x]]></text>${SHAPE}`), "cdata");
rejects("processing instruction", `<?xml-stylesheet href="https://evil.test/a.css"?>${wrap(SHAPE)}`, "processing-instruction");
rejects("null byte", wrap(`<text>a${NUL}b</text>${SHAPE}`), "control-characters");
rejects("bad character reference (NUL)", wrap(`<text>&#0;</text>${SHAPE}`), "bad-character-reference");
rejects("bad character reference (surrogate)", wrap(`<text>&#xD800;</text>${SHAPE}`), "bad-character-reference");
rejects("unquoted attribute", wrap('<path d=M0 />'), "unquoted-attribute");
rejects("duplicate attribute", wrap('<path d="M0 0" d="M1 1"/>'), "duplicate-attribute");
rejects("less-than in attribute", wrap('<path d="M0 0" fill="a<b"/>'), "bad-attribute");
rejects("mismatched tag", wrap('<g><path d="M0 0"/></path></g>'), "mismatched-tag");
rejects("unclosed element", `${OPEN}<g><path d="M0 0"/>`);
rejects("two roots", `${wrap(SHAPE)}${wrap(SHAPE)}`, "multiple-roots");
rejects("text outside root", `hello ${wrap(SHAPE)}`, "text-outside-root");
rejects("empty input", "", "empty");
rejects("not svg root", `<html xmlns="http://www.w3.org/1999/xhtml"><body/></html>`, "root-not-svg");
rejects("too deep", wrap("<g>".repeat(30) + SHAPE + "</g>".repeat(30)), "too-deep");
rejects("too many elements", wrap('<path d="M0 0"/>'.repeat(3100)), "too-many-elements");
rejects("too large", wrap(`<text>${"a".repeat(300 * 1024)}</text>${SHAPE}`), "too-large");
rejects("no drawing", wrap("<g/>"), "empty-drawing");
rejects("only a title", wrap("<title>x</title>"), "empty-drawing");
rejects("no viewBox, no size", '<svg xmlns="http://www.w3.org/2000/svg"><path d="M0 0L1 1"/></svg>', "no-viewbox");
rejects("zero viewBox", wrap(SHAPE, '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 0 0">'), "no-viewbox");

// ---- accepted, but the dangerous part must be gone ---------------------
cleans("unknown attribute and class are dropped", wrap('<path d="M0 0L5 5" class="x" data-a="1" aria-hidden="true" foo="bar"/>'), [/class=/, /data-/, /foo=/, /aria-/]);
cleans("href on a path is dropped", wrap('<path d="M0 0L5 5" href="javascript:1"/>'), [/href=/]);
cleans("invalid fill is dropped", wrap('<path d="M0 0L5 5" fill="red;onload=1"/>'), [/onload/]);
cleans("invalid d is dropped", wrap('<path d="M0 0 <script>"/>' + SHAPE), [/script/]);
cleans("text is escaped", wrap(`<text x="1" y="1">&lt;script&gt;alert(1)&lt;/script&gt;</text>${SHAPE}`), [/<script/]);
cleans("title is escaped", wrap(`<title>&lt;img src=x onerror=alert(1)&gt;</title>${SHAPE}`), [/<img/]);
cleans("unknown element is removed", wrap(`<blink>hi</blink>${SHAPE}`), [/blink/]);
cleans("comment is dropped", wrap(`<!-- <script>alert(1)</script> -->${SHAPE}`), [/script/, /<!--/]);

// ---- valid input is kept ------------------------------------------------
{
  const result = sanitizeSvg(wrap('<g fill="#112233" stroke="currentColor" stroke-width="2"><path id="a" d="M2 2 L22 22"/><circle cx="12" cy="12" r="4" fill="url(#g)"/></g><defs><linearGradient id="g"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient></defs>'));
  check("valid: accepted", result.ok, JSON.stringify(result.issues));
  if (result.ok) {
    check("valid: viewBox kept", result.info.viewBox.width === 24 && result.info.viewBox.height === 24);
    check("valid: colours reported", result.info.colors.includes("#112233") && result.info.hasGradients && result.info.usesCurrentColor);
    check("valid: not themeable while a fixed colour remains", result.info.themeable === false);
    check("valid: namespace written once", (result.markup.match(/xmlns=/g) ?? []).length === 1);
    check("valid: gradient reference kept", result.markup.includes('fill="url(#g)"'));
  }
}
{
  const result = sanitizeSvg('<svg width="48" height="24"><rect width="48" height="24" fill="red"/></svg>');
  check("derived viewBox", result.ok && result.info.viewBox.width === 48 && result.info.viewBox.height === 24 && result.issues.some((i) => i.code === "viewbox-derived"));
}
{
  const result = sanitizeSvg(wrap('<path d="M0 0L5 5" style="fill:#abcdef;stroke:red;stroke-width:3;unknown:1"/>'));
  check("style converted to attributes", result.ok && result.markup.includes('fill="#abcdef"') && !result.markup.includes("style="), result.ok ? result.markup : "");
}
{
  const result = sanitizeSvg(wrap('<path d="M0 0L5 5" fill="url(#missing)"/>'));
  check("dangling reference removed", result.ok && !result.markup.includes("missing") && result.issues.some((i) => i.code === "missing-reference"));
}
{
  const result = sanitizeSvg(wrap('<path id="a" d="M0 0L5 5"/><use href="#a"/><use href="#nope"/>'));
  check("use: internal kept, dangling removed", result.ok && (result.markup.match(/<use /g) ?? []).length === 1, result.ok ? result.markup : "");
}
{
  const result = sanitizeSvg(wrap('<path d="M0 0L5 5" fill="#336699"/><circle cx="1" cy="1" r="1" stroke="rgb(1,2,3)"/>'), { themeColors: true });
  check("themeColors recolours to currentColor", result.ok && result.info.themeable && !/#336699|rgb\(/.test(result.markup), result.ok ? result.markup : "");
}
{
  const result = sanitizeSvg(wrap('<path d="M0 0L5 5"/>'), { themeColors: true });
  check("themeColors with no paint sets fill on root", result.ok && result.markup.includes('fill="currentColor"'));
}

{
  // Colours that start with a letter look like "#id" but are colours (this once deleted white fills).
  const result = sanitizeSvg(wrap('<rect width="9" height="9" fill="#fff"/><rect width="9" height="9" fill="#abc" stroke="#facade"/><circle cx="1" cy="1" r="1" fill="#FFFFFF" stroke="#ccc"/>'));
  check("letter-first hex colours are kept", result.ok && ["#fff", "#abc", "#facade", "#FFFFFF", "#ccc"].every((colour) => result.markup.includes(`"${colour}"`)), result.ok ? result.markup : JSON.stringify(result.issues));
  check("letter-first hex colours raise no missing-reference warning", result.ok && !result.issues.some((i) => i.code === "missing-reference"));
}

// ---- idempotence: cleaning clean output changes nothing ---------------
for (const [name, source] of [
  ["gradient art", wrap('<defs><linearGradient id="g"><stop offset="0" stop-color="#fff"/></linearGradient></defs><rect width="20" height="20" fill="url(#g)"/>')],
  ["style art", wrap('<path d="M0 0L5 5" style="fill:#abcdef;stroke-width:2"/>')],
  ["text art", wrap('<text x="1" y="9" font-size="8">a &amp; b &lt; c</text>')],
  ["noisy art", wrap('<g class="x" data-q="1"><path d="M0 0L5 5" id="p"/></g>')],
] as const) {
  const first = sanitizeSvg(source);
  if (!first.ok) { check(`idempotent: ${name}`, false, JSON.stringify(first.issues)); continue; }
  const second = sanitizeSvg(first.markup);
  check(`idempotent: ${name}`, second.ok && second.markup === first.markup, second.ok ? second.markup : JSON.stringify(second.issues));
  if (second.ok) check(`idempotent: ${name} has no warnings the second time`, second.issues.length === 0, JSON.stringify(second.issues));
}

// ---- hostile input must never throw or hang ---------------------------
const started = Date.now();
const hostile = [
  "<", "<svg", "<svg ", "<svg a", '<svg a="', "<svg a='", "</", "<?", "<!--", "<![", "&", "&#", "&#x;", wrap("&#x110000;"),
  "<svg>".repeat(5000), "<a ".repeat(50000), "x".repeat(2_000_000), wrap(`<path d="${"M0 0 ".repeat(30000)}"/>`),
  wrap(`<path d="M0 0" transform="${"translate(1) ".repeat(5000)}"/>`), wrap(`<text>${"&amp;".repeat(30000)}</text>${SHAPE}`),
];
for (const [index, sample] of hostile.entries()) {
  try {
    const result = sanitizeSvg(sample);
    check(`hostile #${index}: returns a result`, typeof result.ok === "boolean");
  } catch (error) {
    check(`hostile #${index}: does not throw`, false, String(error));
  }
}
check("hostile inputs finish quickly", Date.now() - started < 5000, `${Date.now() - started} ms`);

console.log(`${pass} passed, ${fail} failed`);
process.exit(fail === 0 ? 0 : 1);
