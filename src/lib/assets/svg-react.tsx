import { createElement, type ReactNode } from "react";
import type { SvgElementNode, SvgNode } from "@/lib/assets/svg-tree";

/**
 * Draws a sanitised SVG tree as React elements.
 *
 * The tree comes out of sanitizeSvg, so every element and attribute is already
 * on an allowlist and every value has been checked. This file adds two more
 * guards of its own: it never builds markup text (no dangerouslySetInnerHTML,
 * so React escapes everything it writes), and it renames ids so two files that
 * both define "gradient" cannot collide on one page.
 */

export interface RenderOptions {
  /** Prefix for every id and reference, unique per asset on the page. */
  idPrefix: string;
  /** Pixel size to draw at. The artwork scales from its viewBox. */
  size?: number;
  /** Spoken name; leave out for a decorative picture. */
  label?: string;
  className?: string;
  /** Extra data attributes for tests and styling hooks. */
  data?: Readonly<Record<string, string>>;
}

/** Attribute names that keep their case in React; everything else with a hyphen becomes camelCase. */
function reactName(name: string): string {
  return name.replace(/-([a-z])/g, (_match, letter: string) => letter.toUpperCase());
}

function prefixed(prefix: string, id: string): string {
  return `${prefix}-${id}`;
}

/** Rewrites url(#id) and a bare #id so they point at the prefixed ids. */
function rewriteReference(prefix: string, name: string, value: string): string {
  const withUrls = value.replace(/url\(\s*#([A-Za-z][\w-]{0,63})\s*\)/g, (_match, id: string) => `url(#${prefixed(prefix, id)})`);
  if (name === "href" && /^#[A-Za-z][\w-]{0,63}$/.test(withUrls)) return `#${prefixed(prefix, withUrls.slice(1))}`;
  return withUrls;
}

function attributesOf(element: SvgElementNode, prefix: string): Record<string, string> {
  const props: Record<string, string> = {};
  for (const [name, value] of Object.entries(element.attrs)) {
    if (name === "id") props.id = prefixed(prefix, value);
    else props[reactName(name)] = rewriteReference(prefix, name, value);
  }
  return props;
}

function renderNode(node: SvgNode, prefix: string, key: number): ReactNode {
  if (node.type === "text") return node.text;
  return createElement(node.name, { key, ...attributesOf(node, prefix) }, ...node.children.map((child, index) => renderNode(child, prefix, index)));
}

/**
 * The finished <svg>. The root keeps only its viewBox from the file; size,
 * accessibility and class come from the caller so the same artwork can sit at
 * any size on any template. Colour comes from the artwork itself: a themeable
 * file paints in currentColor and so follows the surrounding text colour.
 */
export function renderSvgTree(root: SvgElementNode, options: RenderOptions): ReactNode {
  const { viewBox, width: _width, height: _height, ...rest } = attributesOf(root, options.idPrefix);
  void _width;
  void _height;
  const pixels = options.size;
  const dataProps: Record<string, string> = {};
  for (const [name, value] of Object.entries(options.data ?? {})) {
    if (/^[a-z][a-z0-9-]{0,30}$/.test(name)) dataProps[`data-${name}`] = value;
  }
  return createElement(
    "svg",
    {
      ...rest,
      ...dataProps,
      xmlns: "http://www.w3.org/2000/svg",
      viewBox,
      ...(pixels === undefined ? {} : { width: pixels, height: pixels }),
      focusable: "false",
      role: options.label ? "img" : undefined,
      "aria-label": options.label,
      "aria-hidden": options.label ? undefined : true,
      className: options.className,
    },
    ...root.children.map((child, index) => renderNode(child, options.idPrefix, index)),
  );
}
