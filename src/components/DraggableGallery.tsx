"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { RotateCcw } from "lucide-react";
import { useMotionSettings } from "@/components/MotionProvider";
import { useCopy } from "@/components/CopyProvider";
import { fill } from "@/lib/copy/format";
import { cn } from "@/lib/utils";

export interface GalleryItem {
  id: string;
  title: string;
  caption: string;
  imageUrl: string;
  href: string;
  /** True for links that leave the site: they open in a new tab with a safe rel. */
  external: boolean;
}

/**
 * Where each card rests on a wide screen: left and top as a share of the
 * stage, plus a small tilt. Full class names so Tailwind can see them at
 * build time. Below the medium breakpoint these classes do nothing and the
 * cards sit in a plain two-column grid.
 */
const SLOTS: readonly string[] = [
  "md:left-[3%] md:top-[4%] md:-rotate-6",
  "md:left-[26%] md:top-[30%] md:rotate-3",
  "md:left-[50%] md:top-[3%] md:rotate-6",
  "md:left-[68%] md:top-[32%] md:-rotate-3",
  "md:left-[10%] md:top-[56%] md:rotate-2",
  "md:left-[40%] md:top-[58%] md:-rotate-5",
];

/** Wide screens with a real pointer. Touch devices and phones get the grid and no dragging. */
const DRAG_QUERY = "(min-width: 768px) and (hover: hover)";

function subscribeToDragQuery(onChange: () => void): () => void {
  const query = window.matchMedia(DRAG_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

const getDragQuerySnapshot = () => window.matchMedia(DRAG_QUERY).matches;
const getDragQueryServerSnapshot = () => false;

interface DraggableGalleryProps {
  items: readonly GalleryItem[];
}

/**
 * Project thumbnails as loose cards. On a wide screen with a mouse they can
 * be dragged anywhere inside the stage, and the card you touch comes to the
 * front. Dragging is only a way to play with the layout: every card is also
 * an ordinary link in reading order, so opening a project never needs a drag
 * (a single click, tap or Enter does it), and keyboard and screen-reader
 * users lose nothing. Without a mouse, or with animation off, the same cards
 * are simply laid out and not draggable.
 */
export function DraggableGallery({ items }: DraggableGalleryProps) {
  const { level } = useMotionSettings();
  const copy = useCopy();
  const wide = React.useSyncExternalStore(subscribeToDragQuery, getDragQuerySnapshot, getDragQueryServerSnapshot);
  const canDrag = wide && level !== "off";

  const stageRef = React.useRef<HTMLUListElement>(null);
  const draggedRef = React.useRef(false);
  const [front, setFront] = React.useState<string | null>(null);
  const [moved, setMoved] = React.useState(false);
  /** Changing the key remounts the cards, which puts them back where they started. */
  const [arrangement, setArrangement] = React.useState(0);

  function resetArrangement() {
    setArrangement((current) => current + 1);
    setFront(null);
    setMoved(false);
  }

  return (
    <div>
      <ul
        ref={stageRef}
        aria-label={copy.a11y.gallery}
        className="grid grid-cols-2 gap-4 sm:gap-6 md:relative md:block md:h-[40rem]"
      >
        {items.map((item, index) => (
          <motion.li
            key={`${arrangement}-${item.id}`}
            drag={canDrag}
            dragConstraints={stageRef}
            dragElastic={0.12}
            dragMomentum={false}
            whileDrag={{ scale: 1.04 }}
            onPointerDown={() => {
              draggedRef.current = false;
              setFront(item.id);
            }}
            onDragStart={() => {
              draggedRef.current = true;
              setMoved(true);
            }}
            className={cn(
              "relative md:absolute md:w-52",
              SLOTS[index % SLOTS.length],
              front === item.id ? "z-20" : "z-10",
              canDrag && "cursor-grab active:cursor-grabbing",
            )}
          >
            <a
              href={item.href}
              draggable={false}
              {...(item.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
              onClick={(event) => {
                // A drag that ends over the link must not also open it.
                if (draggedRef.current) event.preventDefault();
              }}
              className="glass block select-none rounded-[var(--radius-lg)] p-2 shadow-[var(--shadow-md)]"
            >
              <span className="relative block aspect-[4/3] overflow-hidden rounded-[var(--radius-md)] bg-[var(--color-bg-elevated)]">
                {/* eslint-disable-next-line @next/next/no-img-element -- remote Cloudinary URL */}
                <img
                  src={item.imageUrl}
                  alt={fill(copy.a11y.projectPreview, { title: item.title })}
                  loading="lazy"
                  decoding="async"
                  draggable={false}
                  className="absolute inset-0 h-full w-full object-cover"
                />
              </span>
              <span className="mt-2 block px-1 pb-1">
                <span className="block font-display text-sm font-semibold text-[var(--color-text)] [overflow-wrap:anywhere]">
                  {item.title}
                </span>
                <span className="block text-xs text-[var(--color-text-subtle)]">{item.caption}</span>
              </span>
            </a>
          </motion.li>
        ))}
      </ul>

      {canDrag && (
        <div className="mt-6 flex items-center justify-center gap-3 text-xs text-[var(--color-text-subtle)]">
          {copy.gallery.hint && <p>{copy.gallery.hint}</p>}
          {moved && (
            <button
              type="button"
              onClick={resetArrangement}
              className="inline-flex items-center gap-1.5 rounded-[var(--radius-full)] border border-[var(--color-border)] px-3 py-1.5 font-medium text-[var(--color-text-muted)] transition-colors hover:text-[var(--color-text)]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              {copy.gallery.reset}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
