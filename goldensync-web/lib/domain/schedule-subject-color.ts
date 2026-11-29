// WHAT: 15 single-hue schedule colors + helpers for pick / uniqueness.
// HOW: Fixed palette by key; suggest first unused; hash fallback for legacy rows.
// SCREEN: My Schedule cards, filter dots, Add/Edit color picker.
// KEEP: Pure — no I/O. Single colors only (no teal/cyan mixes). RISK: Low.

/**
 * Per-course schedule colors (PURE).
 */

/* Relative .ts so node --test loads without path aliases. */
import { normalizeCourseCode } from "./course-code.ts";

export type ScheduleColorKey =
  | "red"
  | "orange"
  | "yellow"
  | "green"
  | "blue"
  | "purple"
  | "pink"
  | "brown"
  | "gray"
  | "white"
  | "black"
  | "maroon"
  | "navy"
  | "olive"
  | "gold";

export type ScheduleSubjectColor = {
  key: ScheduleColorKey;
  /** CSS color for swatch / left bar. */
  swatchCss: string;
  /** Short human label (e.g. "Blue"). */
  label: string;
};

/** 15 solid single hues for subject coloring. */
export const SCHEDULE_COLOR_PALETTE: readonly ScheduleSubjectColor[] = [
  { key: "red", swatchCss: "#ef4444", label: "Red" },
  { key: "orange", swatchCss: "#f97316", label: "Orange" },
  { key: "yellow", swatchCss: "#eab308", label: "Yellow" },
  { key: "green", swatchCss: "#22c55e", label: "Green" },
  { key: "blue", swatchCss: "#3b82f6", label: "Blue" },
  { key: "purple", swatchCss: "#a855f7", label: "Purple" },
  { key: "pink", swatchCss: "#ec4899", label: "Pink" },
  { key: "brown", swatchCss: "#92400e", label: "Brown" },
  { key: "gray", swatchCss: "#9ca3af", label: "Gray" },
  { key: "white", swatchCss: "#f3f4f6", label: "White" },
  { key: "black", swatchCss: "#111827", label: "Black" },
  { key: "maroon", swatchCss: "#7f1d1d", label: "Maroon" },
  { key: "navy", swatchCss: "#1e3a8a", label: "Navy" },
  { key: "olive", swatchCss: "#4d7c0f", label: "Olive" },
  { key: "gold", swatchCss: "#ca8a04", label: "Gold" },
] as const;

export const SCHEDULE_COLOR_KEYS = SCHEDULE_COLOR_PALETTE.map(
  (c) => c.key,
) as ScheduleColorKey[];

const BY_KEY = new Map(
  SCHEDULE_COLOR_PALETTE.map((c) => [c.key, c] as const),
);

export function isScheduleColorKey(value: string): value is ScheduleColorKey {
  return BY_KEY.has(value as ScheduleColorKey);
}

/** Resolve palette entry by key; falls back to blue. */
export function scheduleColorByKey(
  key: string | null | undefined,
): ScheduleSubjectColor {
  if (key && isScheduleColorKey(key)) return BY_KEY.get(key)!;
  return BY_KEY.get("blue")!;
}

/** First palette key not in usedKeys; if all taken, returns blue. */
export function suggestUniqueColorKey(
  usedKeys: Iterable<string>,
): ScheduleColorKey {
  const used = new Set(
    [...usedKeys].filter((k): k is ScheduleColorKey => isScheduleColorKey(k)),
  );
  for (const c of SCHEDULE_COLOR_PALETTE) {
    if (!used.has(c.key)) return c.key;
  }
  return "blue";
}

/** Simple stable string hash → non-negative int. */
function hashCourseCode(norm: string): number {
  let h = 0;
  for (let i = 0; i < norm.length; i++) {
    h = (h * 31 + norm.charCodeAt(i)) >>> 0;
  }
  return h;
}

/**
 * Legacy fallback: hash course code into palette when colorKey missing.
 */
export function scheduleColorForCourseCode(
  courseCode: string,
): ScheduleSubjectColor {
  const norm = normalizeCourseCode(courseCode);
  if (!norm) return SCHEDULE_COLOR_PALETTE[4]!; // blue
  const idx = hashCourseCode(norm) % SCHEDULE_COLOR_PALETTE.length;
  return SCHEDULE_COLOR_PALETTE[idx]!;
}

/**
 * Prefer stored colorKey; else hash course code.
 */
export function resolveScheduleColor(
  colorKey: string | null | undefined,
  courseCode: string,
): ScheduleSubjectColor {
  if (colorKey && isScheduleColorKey(colorKey)) {
    return scheduleColorByKey(colorKey);
  }
  return scheduleColorForCourseCode(courseCode);
}
