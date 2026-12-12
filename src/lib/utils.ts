import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Merge conditional class names and resolve Tailwind conflicts.
 * Use this instead of string concatenation anywhere className is composed.
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/**
 * Format a date as a short, readable string (e.g. "Jan 2024").
 * Used across experience, education and blog timelines.
 */
export function formatMonthYear(date: string): string {
  const parsed = new Date(date);
  return parsed.toLocaleDateString("en-US", { month: "short", year: "numeric" });
}

/**
 * Clamp a number between a min and max — used for animated counters
 * and progress bars so values never overflow their visual bounds.
 */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}
