/**
 * WHAT: Shared Compact + tinted glass classes for native selects and form labels.
 * HOW: Matches core Input (48px high, 14px radius) and FormField label (14px medium, 20px line-height, 8px gap).
 * SCREEN: Form dropdowns and labels across all modals and panels so side-by-side fields align cleanly.
 * EDIT: Keep height (h-12 min-h-12) in sync with inputShellVariants in components/core/input.tsx.
 * KEEP: Focus ring tokens and rounded-[14px]. RISK: Low — visual only.
 */

/** Darker tinted input shell shared by Compact Input / Textarea / select (no nested blur). */
export const compactFloatShellClass = [
  "border-[var(--glass-input-border)]",
  "bg-[var(--glass-input-bg)]",
  "text-white",
  "hover:border-white/40",
  "hover:bg-[var(--glass-input-bg-hover)]",
].join(" ");

/** WHAT: Standard form label style matching FormField so selects and inputs share the same top baseline. RISK: Low. */
export const fieldLabelClass =
  "text-caption font-medium leading-none text-text-primary/85";

/** WHAT: Native `<select>` matching core Compact Input (36px high, 12px radius, white text). RISK: Low. */
export const compactSelectClass = [
  "box-border h-9 min-h-9 w-full appearance-none rounded-[12px] border px-3 py-0",
  "text-ui font-normal text-white antialiased leading-none [color-scheme:dark]",
  "focus:border-border-focus focus:outline-2 focus:outline-offset-2 focus:outline-border-focus focus:shadow-[0_0_0_3px_var(--focus-ring-glow)]",
  compactFloatShellClass,
].join(" ");
