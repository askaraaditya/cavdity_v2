"use client";

import * as React from "react";
import { motion, useScroll, useSpring, type MotionValue } from "framer-motion";
import { useMotionSettings } from "@/components/MotionProvider";
import { cn } from "@/lib/utils";

/**
 * "SVG follow scroll" (Skiper UI, Skiper19): a stroke that draws itself as the
 * page is scrolled. The path below is that component's own, unchanged; what
 * differs from the original is how it sits in this site:
 *
 *  - It is typed (no `any`), takes its colour, width, end caps and opacity from
 *    the design tokens in src/app/scroll.css, and is decorative only
 *    (aria-hidden, no pointer events, behind the content).
 *  - It is drawn in the page margins, never under text. A visible line under
 *    small text cannot keep WCAG AA contrast for every theme (muted and subtle
 *    text have almost no headroom), so the line is masked out across the
 *    content column and only shows where nothing is written. That needs a
 *    margin, so it appears from 88rem (1408px) wide. Below that, and for
 *    visitors who prefer reduced motion, it is not drawn at all.
 *  - A page is longer than one stroke, so the stroke is repeated down the page,
 *    mirrored every other time, each repeat drawing as its own part scrolls by.
 */

/** The stroke, exactly as published in Skiper19. Its bounding box is x 10 to 1264, y 10 to 2669. */
const TRAIL_PATH =
  "M876.605 394.131C788.982 335.917 696.198 358.139 691.836 416.303C685.453 501.424 853.722 498.43 941.95 409.714C1016.1 335.156 1008.64 186.907 906.167 142.846C807.014 100.212 712.699 198.494 789.049 245.127C889.053 306.207 986.062 116.979 840.548 43.3233C743.932 -5.58141 678.027 57.1682 672.279 112.188C666.53 167.208 712.538 172.943 736.353 163.088C760.167 153.234 764.14 120.924 746.651 93.3868C717.461 47.4252 638.894 77.8642 601.018 116.979C568.164 150.908 557 201.079 576.467 246.924C593.342 286.664 630.24 310.55 671.68 302.614C756.114 286.446 729.747 206.546 681.86 186.442C630.54 164.898 492 209.318 495.026 287.644C496.837 334.494 518.402 366.466 582.455 367.287C680.013 368.538 771.538 299.456 898.634 292.434C1007.02 286.446 1192.67 309.384 1242.36 382.258C1266.99 418.39 1273.65 443.108 1247.75 474.477C1217.32 511.33 1149.4 511.259 1096.84 466.093C1044.29 420.928 1029.14 380.576 1033.97 324.172C1038.31 273.428 1069.55 228.986 1117.2 216.384C1152.2 207.128 1188.29 213.629 1194.45 245.127C1201.49 281.062 1132.22 280.104 1100.44 272.673C1065.32 264.464 1044.22 234.837 1032.77 201.413C1019.29 162.061 1029.71 131.126 1056.44 100.965C1086.19 67.4032 1143.96 54.5526 1175.78 86.1513C1207.02 117.17 1186.81 143.379 1156.22 166.691C1112.57 199.959 1052.57 186.238 999.784 155.164C957.312 130.164 899.171 63.7054 931.284 26.3214C952.068 2.12513 996.288 3.87363 1007.22 43.58C1018.15 83.2749 1003.56 122.644 975.969 163.376C948.377 204.107 907.272 255.122 913.558 321.045C919.727 385.734 990.968 497.068 1063.84 503.35C1111.46 507.456 1166.79 511.984 1175.68 464.527C1191.52 379.956 1101.26 334.985 1030.29 377.017C971.109 412.064 956.297 483.647 953.797 561.655C947.587 755.413 1197.56 941.828 936.039 1140.66C745.771 1285.32 321.926 950.737 134.536 1202.19C-6.68295 1391.68 -53.4837 1655.38 131.935 1760.5C478.381 1956.91 1124.19 1515 1201.28 1997.83C1273.66 2451.23 100.805 1864.7 303.794 2668.89";

/** The path's bounding box plus room for the thickest stroke any template uses (30 units, 15 each side). */
const VIEWBOX = { x: -20, y: -20, width: 1304, height: 2709 } as const;
const VIEWBOX_ATTRIBUTE = `${VIEWBOX.x} ${VIEWBOX.y} ${VIEWBOX.width} ${VIEWBOX.height}`;
/** Height of one repeat per unit of width. Matches the aspect-[1304/2709] class below. */
const HEIGHT_PER_WIDTH = VIEWBOX.height / VIEWBOX.width;
/** The widest a repeat gets, in px. Matches max-w-[120rem] below: wider screens just get larger margins. */
const MAX_REPEAT_WIDTH = 1920;

/** The spring that makes the drawing trail a little behind the scroll instead of ticking with it. */
const DRAW_SPRING = { stiffness: 400, damping: 90 } as const;

interface LinePathProps {
  /** 0 when the stroke's box reaches the lower part of the screen, 1 when it has mostly gone past. */
  scrollYProgress: MotionValue<number>;
  className?: string;
}

/**
 * The stroke itself. Same API as the original (a className and the scroll
 * progress). The original drew it with pathLength 0.5 to 1 plus a dash offset
 * of 1 minus that, which shows nothing at 0.5 and all of it at 1; here the
 * smoothed progress is the path length directly, which draws the same thing.
 */
export function LinePath({ scrollYProgress, className }: LinePathProps) {
  const pathLength = useSpring(scrollYProgress, DRAW_SPRING);

  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox={VIEWBOX_ATTRIBUTE}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("block h-full w-full", className)}
    >
      <path d={TRAIL_PATH} className="scroll-trail-track" />
      <motion.path d={TRAIL_PATH} style={{ pathLength }} className="scroll-trail-line" />
    </svg>
  );
}

/** One repeat of the stroke. It owns its scroll progress, measured against its own box. */
function TrailRepeat({ mirrored }: { mirrored: boolean }) {
  const ref = React.useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 85%", "end 35%"] });

  return (
    <div ref={ref} data-trail-repeat="" className="scroll-trail-repeat aspect-[1304/2709] w-full max-w-[120rem] shrink-0">
      <LinePath scrollYProgress={scrollYProgress} className={mirrored ? "-scale-x-100" : undefined} />
    </div>
  );
}

interface ScrollTrailProps {
  children: React.ReactNode;
  /** The admin's depth switch. When false the zone is a plain wrapper. */
  enabled: boolean;
}

/**
 * Wraps a run of sections and draws the stroke down the margins behind them,
 * repeating it as often as the run is tall. Only with animation set to Full.
 */
export function ScrollTrail({ children, enabled }: ScrollTrailProps) {
  const { level } = useMotionSettings();
  const zoneRef = React.useRef<HTMLDivElement>(null);
  const [repeats, setRepeats] = React.useState(0);
  const active = enabled && level === "full";

  React.useEffect(() => {
    const zone = zoneRef.current;
    if (!active || !zone) return undefined;
    const measure = () => {
      const repeatHeight = Math.min(zone.clientWidth, MAX_REPEAT_WIDTH) * HEIGHT_PER_WIDTH;
      setRepeats(repeatHeight > 0 ? Math.ceil(zone.clientHeight / repeatHeight) : 0);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(zone);
    return () => observer.disconnect();
  }, [active]);

  return (
    <div ref={zoneRef} className="relative isolate">
      {active && repeats > 0 && (
        // Hidden below 88rem: the stroke only shows in the margins, which need that much width.
        <div
          aria-hidden="true"
          className="scroll-trail pointer-events-none absolute inset-0 -z-10 hidden flex-col items-center overflow-clip min-[88rem]:flex"
        >
          {Array.from({ length: repeats }, (_, index) => (
            <TrailRepeat key={index} mirrored={index % 2 === 1} />
          ))}
        </div>
      )}
      {children}
    </div>
  );
}
