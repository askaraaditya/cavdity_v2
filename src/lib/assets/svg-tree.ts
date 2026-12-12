/** A small, plain tree for SVG: what the parser produces and the sanitizer rebuilds. */

export interface SvgElementNode {
  type: "element";
  /** Case-sensitive local name, as written (for example `linearGradient`). */
  name: string;
  attrs: Record<string, string>;
  children: SvgNode[];
  /** 1-based line of the opening tag in the source, for error messages. */
  line: number;
}

export interface SvgTextNode {
  type: "text";
  text: string;
}

export type SvgNode = SvgElementNode | SvgTextNode;

export interface SvgIssue {
  level: "error" | "warning";
  /** Stable machine-readable code, used by tests and the admin editor. */
  code: string;
  message: string;
  line?: number;
}

export interface SvgViewBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface SvgInfo {
  viewBox: SvgViewBox;
  /** Intrinsic size in px (from width and height, else from the viewBox). */
  width: number;
  height: number;
  aspectRatio: number;
  elementCount: number;
  /** Size of the cleaned markup, in bytes. */
  byteLength: number;
  /** Distinct hard-coded colours, lower-case. Excludes none, currentColor and theme tokens. */
  colors: string[];
  usesCurrentColor: boolean;
  usesThemeTokens: boolean;
  hasGradients: boolean;
  /** True when nothing is painted in a fixed colour, so the artwork follows the theme. */
  themeable: boolean;
}

export type SanitizeResult =
  | { ok: true; tree: SvgElementNode; markup: string; info: SvgInfo; issues: SvgIssue[] }
  | { ok: false; issues: SvgIssue[] };
