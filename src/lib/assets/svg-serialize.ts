import type { SvgElementNode, SvgNode } from "@/lib/assets/svg-tree";

/**
 * Writes a sanitized tree back to text. The text is built from the tree, never
 * copied from the upload, so every character that reaches the database or a
 * browser was put there by this function: names come from an allowlist,
 * values are escaped here.
 */

const SVG_NAMESPACE = "http://www.w3.org/2000/svg";

function escapeText(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function escapeAttribute(value: string): string {
  return escapeText(value).replace(/"/g, "&quot;");
}

function serializeNode(node: SvgNode, isRoot: boolean): string {
  if (node.type === "text") return escapeText(node.text);

  const attributes = Object.entries(node.attrs).map(([name, value]) => ` ${name}="${escapeAttribute(value)}"`);
  const namespace = isRoot ? ` xmlns="${SVG_NAMESPACE}"` : "";
  if (node.children.length === 0) return `<${node.name}${namespace}${attributes.join("")}/>`;
  return `<${node.name}${namespace}${attributes.join("")}>${node.children.map((child) => serializeNode(child, false)).join("")}</${node.name}>`;
}

export function serializeSvg(root: SvgElementNode): string {
  return serializeNode(root, true);
}
