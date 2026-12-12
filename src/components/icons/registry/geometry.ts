/**
 * Small helpers that turn a shape into SVG path data, so an icon can be written
 * as a handful of readable calls instead of long strings. Everything here runs
 * once, when the registry is first loaded, and returns plain strings.
 */

/** Rounds to two decimals so generated path data stays short and free of float noise. */
function n(value: number): string {
  return String(Math.round(value * 100) / 100);
}

/** A circle as a closed path. */
export function circle(cx: number, cy: number, r: number): string {
  return `M${n(cx - r)} ${n(cy)}a${n(r)} ${n(r)} 0 1 0 ${n(2 * r)} 0a${n(r)} ${n(r)} 0 1 0 ${n(-2 * r)} 0z`;
}

/** A tiny circle: with a round cap it reads as a dot, and it still shows with square caps. */
export function dot(cx: number, cy: number): string {
  return circle(cx, cy, 0.6);
}

/** A rectangle, optionally with rounded corners, as a closed path. */
export function rect(x: number, y: number, w: number, h: number, r = 0): string {
  if (r <= 0) return `M${n(x)} ${n(y)}h${n(w)}v${n(h)}h${n(-w)}z`;
  const iw = w - 2 * r;
  const ih = h - 2 * r;
  return `M${n(x + r)} ${n(y)}h${n(iw)}a${n(r)} ${n(r)} 0 0 1 ${n(r)} ${n(r)}v${n(ih)}a${n(r)} ${n(r)} 0 0 1 ${n(-r)} ${n(r)}h${n(-iw)}a${n(r)} ${n(r)} 0 0 1 ${n(-r)} ${n(-r)}v${n(-ih)}a${n(r)} ${n(r)} 0 0 1 ${n(r)} ${n(-r)}z`;
}

/** One straight segment. */
export function line(x1: number, y1: number, x2: number, y2: number): string {
  return `M${n(x1)} ${n(y1)}L${n(x2)} ${n(y2)}`;
}

/** An ellipse turned by `deg` degrees, as a closed path. */
export function ellipse(cx: number, cy: number, rx: number, ry: number, deg = 0): string {
  const angle = (deg * Math.PI) / 180;
  const dx = rx * Math.cos(angle);
  const dy = rx * Math.sin(angle);
  const start = `${n(cx - dx)} ${n(cy - dy)}`;
  const end = `${n(cx + dx)} ${n(cy + dy)}`;
  return `M${start}A${n(rx)} ${n(ry)} ${n(deg)} 1 0 ${end}A${n(rx)} ${n(ry)} ${n(deg)} 1 0 ${start}z`;
}

/** A gear outline: `teeth` trapezoidal teeth between an inner and an outer radius. */
export function gear(cx: number, cy: number, outer: number, inner: number, teeth: number): string {
  const pitch = (2 * Math.PI) / teeth;
  const points: string[] = [];
  const at = (angle: number, radius: number) => `${n(cx + radius * Math.cos(angle))} ${n(cy + radius * Math.sin(angle))}`;
  for (let tooth = 0; tooth < teeth; tooth += 1) {
    const centre = tooth * pitch - Math.PI / 2;
    points.push(at(centre - pitch * 0.32, inner), at(centre - pitch * 0.18, outer), at(centre + pitch * 0.18, outer), at(centre + pitch * 0.32, inner));
  }
  return `M${points.join("L")}z`;
}
