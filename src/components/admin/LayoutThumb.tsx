import type { HeroLayout, NavStyle, ProjectsLayout, SkillsLayout, TestimonialsLayout } from "@/lib/appearance";

/**
 * Tiny wireframes that show what each layout option arranges, so the admin
 * can choose by shape instead of by name. Purely decorative (the option's
 * label carries the meaning), built only from design tokens.
 */

const LINE = "rounded-[2px] bg-[var(--color-text-subtle)]";
const STRONG = "rounded-[2px] bg-[var(--color-text)]";
const BLOCK = "rounded-[3px] bg-primary";
const TILE = "rounded-[3px] bg-[var(--color-border-strong)]/25";

function Frame({ children }: { children: React.ReactNode }) {
  return (
    <span
      aria-hidden="true"
      className="relative block aspect-[16/10] w-full overflow-hidden rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg)] p-2"
    >
      {children}
    </span>
  );
}

export type LayoutThumbProps =
  | { kind: "hero"; value: HeroLayout }
  | { kind: "projects"; value: ProjectsLayout }
  | { kind: "skills"; value: SkillsLayout }
  | { kind: "nav"; value: NavStyle }
  | { kind: "testimonials"; value: TestimonialsLayout };

export function LayoutThumb(props: LayoutThumbProps) {
  if (props.kind === "hero") {
    if (props.value === "split") {
      return (
        <Frame>
          <span className="grid h-full grid-cols-[1.3fr_1fr] items-center gap-2">
            <span className="space-y-1.5">
              <span className={`block h-2 w-full ${STRONG}`} />
              <span className={`block h-2 w-3/4 ${BLOCK}`} />
              <span className={`block h-1 w-full ${LINE}`} />
              <span className={`block h-1 w-5/6 ${LINE}`} />
            </span>
            <span className={`block h-full max-h-14 w-full ${TILE}`} />
          </span>
        </Frame>
      );
    }
    if (props.value === "centered") {
      return (
        <Frame>
          <span className="flex h-full flex-col items-center justify-center gap-1.5">
            <span className={`block h-4 w-4 ${TILE}`} />
            <span className={`block h-2 w-2/3 ${STRONG}`} />
            <span className={`block h-1.5 w-1/2 ${BLOCK}`} />
            <span className={`block h-1 w-3/4 ${LINE}`} />
          </span>
        </Frame>
      );
    }
    return (
      <Frame>
        <span className="flex h-full flex-col justify-center gap-1.5">
          <span className={`block h-3.5 w-full ${STRONG}`} />
          <span className={`block h-2 w-2/3 ${BLOCK}`} />
          <span className="flex items-center gap-1.5">
            <span className={`block h-4 w-4 shrink-0 ${TILE}`} />
            <span className={`block h-1 flex-1 ${LINE}`} />
          </span>
        </span>
      </Frame>
    );
  }

  if (props.kind === "projects") {
    if (props.value === "grid") {
      return (
        <Frame>
          <span className="grid h-full grid-cols-2 grid-rows-2 gap-1.5">
            <span className={TILE} />
            <span className={TILE} />
            <span className={TILE} />
            <span className={TILE} />
          </span>
        </Frame>
      );
    }
    if (props.value === "list") {
      return (
        <Frame>
          <span className="flex h-full flex-col gap-1.5">
            <span className={`block flex-1 ${TILE}`} />
            <span className={`block flex-1 ${TILE}`} />
            <span className={`block flex-1 ${TILE}`} />
          </span>
        </Frame>
      );
    }
    if (props.value === "depth") {
      return (
        <Frame>
          <span className="grid h-full grid-cols-2 items-center gap-2">
            {[0, 1].map((card) => (
              <span key={card} className={`relative block h-full ${TILE}`}>
                <span className={`absolute -top-0.5 left-1.5 right-1.5 h-4 ${BLOCK} opacity-80 shadow-[0_3px_0_rgba(0,0,0,0.18)]`} />
                <span className={`absolute bottom-2 left-1.5 h-1.5 w-2/3 ${STRONG}`} />
              </span>
            ))}
          </span>
        </Frame>
      );
    }
    return (
      <Frame>
        <span className="grid h-full grid-cols-3 grid-rows-2 gap-1.5">
          <span className={`col-span-2 ${BLOCK} opacity-70`} />
          <span className={TILE} />
          <span className={TILE} />
          <span className={`col-span-2 ${TILE}`} />
        </span>
      </Frame>
    );
  }

  if (props.kind === "skills") {
    if (props.value === "bars") {
      return (
        <Frame>
          <span className="flex h-full flex-col justify-center gap-2">
            {["w-5/6", "w-2/3", "w-3/4"].map((width) => (
              <span key={width} className="block h-1.5 w-full rounded-full bg-[var(--color-border)]">
                <span className={`block h-full rounded-full bg-primary ${width}`} />
              </span>
            ))}
          </span>
        </Frame>
      );
    }
    if (props.value === "deck") {
      return (
        <Frame>
          <span className="flex h-full items-center justify-center gap-1">
            {["-rotate-6", "-rotate-2", "rotate-2", "rotate-6"].map((tilt, index) => (
              <span key={tilt} className={`block h-9 w-6 ${tilt} ${index === 1 ? "-translate-y-1 bg-primary" : TILE}`} />
            ))}
          </span>
        </Frame>
      );
    }
    return (
      <Frame>
        <span className="flex h-full flex-wrap content-center gap-1.5">
          {["w-8", "w-6", "w-10", "w-7", "w-9", "w-6"].map((width, index) => (
            <span
              key={`${width}-${index}`}
              className={`block h-3 rounded-full ${width} ${index % 3 === 0 ? "bg-primary" : "bg-[var(--color-border-strong)]/25"}`}
            />
          ))}
        </span>
      </Frame>
    );
  }

  if (props.kind === "testimonials") {
    return props.value === "grid" ? (
      <Frame>
        <span className="grid h-full grid-cols-3 gap-1.5">
          <span className={TILE} />
          <span className={TILE} />
          <span className={TILE} />
        </span>
      </Frame>
    ) : (
      <Frame>
        <span className="grid h-full grid-cols-3 items-start gap-1.5">
          <span className="space-y-1.5">
            <span className={`block h-7 ${BLOCK} opacity-70`} />
            <span className={`block h-4 ${TILE}`} />
          </span>
          <span className="space-y-1.5">
            <span className={`block h-4 ${TILE}`} />
            <span className={`block h-7 ${TILE}`} />
          </span>
          <span className="space-y-1.5">
            <span className={`block h-6 ${TILE}`} />
            <span className={`block h-5 ${BLOCK} opacity-70`} />
          </span>
        </span>
      </Frame>
    );
  }

  if (props.value === "dock") {
    return (
      <Frame>
        <span className={`block h-2 w-1/4 ${STRONG}`} />
        <span className={`mt-2 block h-2 w-2/3 ${STRONG}`} />
        <span className="absolute inset-x-0 bottom-1.5 mx-auto flex w-fit items-end gap-1 rounded-full border border-[var(--color-border-strong)]/40 bg-[var(--color-border-strong)]/15 px-2 py-1">
          {["h-2 w-2", "h-3 w-3", "h-4 w-4", "h-3 w-3", "h-2 w-2"].map((size, index) => (
            <span key={`${size}-${index}`} className={`block rounded-full bg-[var(--color-text)] ${size}`} />
          ))}
        </span>
      </Frame>
    );
  }

  return props.value === "bar" ? (
    <Frame>
      <span className="block h-3 w-full rounded-[2px] border-b border-[var(--color-border-strong)]/40 bg-[var(--color-border-strong)]/15" />
      <span className={`mt-3 block h-2 w-2/3 ${STRONG}`} />
      <span className={`mt-1.5 block h-1 w-1/2 ${LINE}`} />
    </Frame>
  ) : (
    <Frame>
      <span className="mx-auto block h-3.5 w-3/4 rounded-full border border-[var(--color-border-strong)]/40 bg-[var(--color-border-strong)]/15" />
      <span className={`mt-3 block h-2 w-2/3 ${STRONG}`} />
      <span className={`mt-1.5 block h-1 w-1/2 ${LINE}`} />
    </Frame>
  );
}
