/**
 * WHAT: Shared Grade Calculator chrome classes.
 * HOW: Hard red titles in centered floating glass capsules — no glow.
 * SCREEN: Grade Calculator panels. RISK: Low.
 */

/** Table column headers — Assessment Task, Max Score, Weight, etc. */
export const CALCULATOR_TABLE_HEAD =
  "text-[10px] font-bold uppercase tracking-wide text-[#dc2626] [text-shadow:none] [filter:none] sm:text-ui-sm";

/**
 * Section labels inside a card — e.g. Numerical grade lookup.
 * Centered floating glass capsule.
 */
export const CALCULATOR_SECTION_LABEL = [
  "mx-auto flex w-fit max-w-full items-center justify-center",
  "rounded-full border border-white/15 bg-white/10 px-4 py-2",
  "shadow-[0_6px_18px_rgba(0,0,0,0.28)]",
  "text-center text-caption font-bold uppercase tracking-wide",
  "text-[#dc2626] [text-shadow:none] [filter:none]",
].join(" ");

/**
 * Numerical lookup — one full-width capsule per row, shared grid columns.
 * WHY: Per-cell table radii balloon when descriptions wrap; grid keeps tabular align + equal size.
 */
export const CALCULATOR_LOOKUP_SCROLL =
  "w-full min-w-0 overflow-x-auto";

export const CALCULATOR_LOOKUP_STACK =
  "flex w-full min-w-[560px] flex-col gap-1.5";

/** Shared 4-col track — identical on header + every data row (phone + desktop). */
export const CALCULATOR_LOOKUP_COLS =
  "grid w-full grid-cols-[5.5rem_5.75rem_4.25rem_minmax(0,1fr)] items-center gap-x-2 px-4 sm:grid-cols-[6rem_6.5rem_5rem_minmax(0,1fr)] sm:gap-x-3 sm:px-5";

export const CALCULATOR_LOOKUP_ROW = [
  "box-border h-11 min-h-11 max-h-11 w-full shrink-0",
  "rounded-full border border-white/15 bg-white/10",
  "shadow-[0_6px_18px_rgba(0,0,0,0.22)]",
  CALCULATOR_LOOKUP_COLS,
].join(" ");

export const CALCULATOR_LOOKUP_ROW_ACTIVE =
  "border-brand-gold/45 bg-brand-gold/20";

/** Lookup column headers — strong hard red, bold, no glow. */
export const CALCULATOR_LOOKUP_HEAD =
  "truncate text-[12px] font-extrabold uppercase tracking-wide text-[#ef4444] [text-shadow:none] [filter:none] sm:text-[16px]";

/** Lookup body cell type — +2px vs prior 11px; single line keeps row height locked. */
export const CALCULATOR_LOOKUP_CELL =
  "truncate text-[13px] leading-none sm:text-[15px]";

/**
 * Card title → centered floating glass capsule (Overall Grade Summary, COx…, etc.).
 * HOW: Restyles `[data-slot=gs-card-header]` + its `h3`.
 */
export const CALCULATOR_CARD_TITLE = [
  /* Header row: center title (+ badge under it when present) */
  "[&_[data-slot=gs-card-header]]:flex-col [&_[data-slot=gs-card-header]]:items-center [&_[data-slot=gs-card-header]]:justify-center",
  "[&_[data-slot=gs-card-header]]:gap-2 [&_[data-slot=gs-card-header]]:border-b-0 [&_[data-slot=gs-card-header]]:pb-space-3",
  /* Title pill */
  "[&_[data-slot=gs-card-header]_h3]:mx-auto [&_[data-slot=gs-card-header]_h3]:w-fit [&_[data-slot=gs-card-header]_h3]:max-w-full",
  "[&_[data-slot=gs-card-header]_h3]:flex-none [&_[data-slot=gs-card-header]_h3]:rounded-full",
  "[&_[data-slot=gs-card-header]_h3]:border [&_[data-slot=gs-card-header]_h3]:border-white/15",
  "[&_[data-slot=gs-card-header]_h3]:bg-white/10 [&_[data-slot=gs-card-header]_h3]:px-4 [&_[data-slot=gs-card-header]_h3]:py-2",
  "[&_[data-slot=gs-card-header]_h3]:text-center [&_[data-slot=gs-card-header]_h3]:text-heading-sm",
  "[&_[data-slot=gs-card-header]_h3]:font-bold [&_[data-slot=gs-card-header]_h3]:leading-snug",
  "[&_[data-slot=gs-card-header]_h3]:text-[#dc2626]",
  "[&_[data-slot=gs-card-header]_h3]:[text-shadow:none] [&_[data-slot=gs-card-header]_h3]:[filter:none]",
  "[&_[data-slot=gs-card-header]_h3]:shadow-[0_6px_18px_rgba(0,0,0,0.28)]",
].join(" ");

/**
 * Grading System card titles — centered hard-bright-red capsule; phone one line (no wrap/cut).
 */
export const GRADING_CARD_TITLE = [
  "[&_[data-slot=gs-card-header]]:flex-col [&_[data-slot=gs-card-header]]:items-center [&_[data-slot=gs-card-header]]:justify-center",
  "[&_[data-slot=gs-card-header]]:gap-2 [&_[data-slot=gs-card-header]]:border-b-0 [&_[data-slot=gs-card-header]]:pb-space-3",
  "[&_[data-slot=gs-card-header]_h3]:mx-auto [&_[data-slot=gs-card-header]_h3]:box-border",
  "[&_[data-slot=gs-card-header]_h3]:w-fit [&_[data-slot=gs-card-header]_h3]:max-w-full",
  "[&_[data-slot=gs-card-header]_h3]:flex-none [&_[data-slot=gs-card-header]_h3]:rounded-full",
  "[&_[data-slot=gs-card-header]_h3]:border [&_[data-slot=gs-card-header]_h3]:border-white/15",
  "[&_[data-slot=gs-card-header]_h3]:bg-white/10",
  "[&_[data-slot=gs-card-header]_h3]:px-2.5 [&_[data-slot=gs-card-header]_h3]:py-1.5 sm:[&_[data-slot=gs-card-header]_h3]:px-4 sm:[&_[data-slot=gs-card-header]_h3]:py-2",
  "[&_[data-slot=gs-card-header]_h3]:text-center [&_[data-slot=gs-card-header]_h3]:font-extrabold",
  "[&_[data-slot=gs-card-header]_h3]:whitespace-nowrap [&_[data-slot=gs-card-header]_h3]:leading-none",
  "[&_[data-slot=gs-card-header]_h3]:text-[clamp(8px,2.35vw,1.125rem)]",
  "[&_[data-slot=gs-card-header]_h3]:text-[#ef4444]",
  "[&_[data-slot=gs-card-header]_h3]:[text-shadow:none] [&_[data-slot=gs-card-header]_h3]:[filter:none]",
  "[&_[data-slot=gs-card-header]_h3]:shadow-[0_6px_18px_rgba(0,0,0,0.28)]",
].join(" ");

/** Inline section label (Domain Note) — same hard red capsule, phone one line. */
export const GRADING_SECTION_LABEL = [
  "mx-auto flex w-fit max-w-full items-center justify-center",
  "rounded-full border border-white/15 bg-white/10 px-2.5 py-1.5 sm:px-4 sm:py-2",
  "shadow-[0_6px_18px_rgba(0,0,0,0.28)]",
  "whitespace-nowrap text-center font-extrabold leading-none tracking-wide",
  "text-[clamp(8px,2.35vw,0.875rem)] uppercase",
  "text-[#ef4444] [text-shadow:none] [filter:none]",
].join(" ");

/**
 * CO card header: one row — title capsule (same height as Edit/Save) + icons.
 * Phone: centered hard-red title; height matches size-9 action buttons.
 */
export const CALCULATOR_CO_HEADER_ACTIONS = [
  "[&_[data-slot=gs-card-header]]:!flex-row [&_[data-slot=gs-card-header]]:!items-center",
  "[&_[data-slot=gs-card-header]]:!justify-between [&_[data-slot=gs-card-header]]:!gap-2",
  "[&_[data-slot=gs-card-header]]:relative",
  /* Title pill — same height as CALCULATOR_CO_ACTION_BTN (36px / 44px) */
  "[&_[data-slot=gs-card-header]_h3]:!mx-0 [&_[data-slot=gs-card-header]_h3]:!min-w-0",
  "[&_[data-slot=gs-card-header]_h3]:!flex-1 [&_[data-slot=gs-card-header]_h3]:!flex",
  "[&_[data-slot=gs-card-header]_h3]:!box-border [&_[data-slot=gs-card-header]_h3]:!overflow-hidden",
  "[&_[data-slot=gs-card-header]_h3]:!h-9 [&_[data-slot=gs-card-header]_h3]:!min-h-9 [&_[data-slot=gs-card-header]_h3]:!max-h-9",
  "[&_[data-slot=gs-card-header]_h3]:!items-center [&_[data-slot=gs-card-header]_h3]:!justify-center",
  "[&_[data-slot=gs-card-header]_h3]:!whitespace-nowrap [&_[data-slot=gs-card-header]_h3]:truncate",
  "[&_[data-slot=gs-card-header]_h3]:!px-3 [&_[data-slot=gs-card-header]_h3]:!py-0",
  "[&_[data-slot=gs-card-header]_h3]:!text-center [&_[data-slot=gs-card-header]_h3]:!text-[12px]",
  "[&_[data-slot=gs-card-header]_h3]:!font-extrabold [&_[data-slot=gs-card-header]_h3]:!leading-none",
  "[&_[data-slot=gs-card-header]_h3]:!text-[#ef4444]",
  "[&_[data-slot=gs-card-header]_h3]:![text-shadow:none] [&_[data-slot=gs-card-header]_h3]:![filter:none]",
  "[&_[data-slot=gs-card-header]_h3]:sm:!h-11 [&_[data-slot=gs-card-header]_h3]:sm:!min-h-11 [&_[data-slot=gs-card-header]_h3]:sm:!max-h-11",
  "[&_[data-slot=gs-card-header]_h3]:sm:!px-4 [&_[data-slot=gs-card-header]_h3]:sm:!text-sm",
  /* Actions: in-flow, never absolute over the title */
  "[&_[data-slot=gs-card-header]>div]:!static [&_[data-slot=gs-card-header]>div]:!relative",
  "[&_[data-slot=gs-card-header]>div]:!inset-auto [&_[data-slot=gs-card-header]>div]:!shrink-0",
].join(" ");

/** Edit / Save icon buttons — hard white tint, bold stroke, no glow. */
export const CALCULATOR_CO_ACTION_BTN = [
  "box-border size-9 min-h-9 min-w-9 rounded-[12px] sm:size-11 sm:min-h-11 sm:min-w-11",
  "border border-white/40 bg-white/18 text-white",
  "hover:border-white/55 hover:bg-white/28 hover:text-white",
  "active:bg-white/32",
  "disabled:border-white/25 disabled:bg-white/10 disabled:text-white/70",
  "[&_svg]:size-[18px] [&_svg]:shrink-0 [&_svg]:stroke-[2.75] [&_svg]:text-white",
  "disabled:[&_svg]:text-white/70",
  "[filter:none] [text-shadow:none] shadow-none",
].join(" ");
