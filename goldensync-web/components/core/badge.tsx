// WHAT: Small static status pill (Success, Warning, etc.) — words carry meaning.
// SCREEN: Tables, cards, chips beside labels (not interactive).
// HOW: class-variance-authority variants for color + sm/md/lg sizes.
// KEEP: Never truncate label text; no click handlers on Badge itself.
// EDIT: badgeVariants color tokens here.
// RISK: Low

/**
 * Badge — Figma `Badge` `13:78`.
 * UI-015: Variant Default|Success|Warning|Error|Accent × Size sm 20 / md 24 / lg 28.
 * Static pill — meaning is in the words, not the color. Never truncate.
 */

import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";

import { cn } from "@/lib/utils";

const badgeVariants = cva(
  [
    "inline-flex shrink-0 items-center justify-center gap-1",
    "h-6 min-h-6 rounded-full border px-[10px] py-0 text-xs font-medium leading-none whitespace-nowrap",
  ].join(" "),
  {
    variants: {
      variant: {
        Default:
          "border-border-default bg-surface-glass-md text-text-secondary",
        Success:
          "border-tint-success-border bg-tint-success-bg text-status-success",
        Warning:
          "border-tint-warning-border bg-tint-warning-bg text-status-warning",
        Error: "border-tint-error-border bg-tint-error-bg text-status-error",
        Accent:
          "border-tint-accent-border bg-tint-accent-bg text-accent-primary",
      },
      size: {
        sm: "h-6 min-h-6 px-[10px] text-xs",
        md: "h-6 min-h-6 px-[10px] text-xs",
        lg: "h-7 min-h-7 px-3 text-xs",
      },
    },
    defaultVariants: {
      variant: "Default",
      size: "sm",
    },
  },
);

export type BadgeVariant = NonNullable<
  VariantProps<typeof badgeVariants>["variant"]
>;
export type BadgeSize = NonNullable<VariantProps<typeof badgeVariants>["size"]>;

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {
  /** Figma `label` text property. */
  label?: string;
}

/**
 * GoldenSync Badge — non-interactive status/label pill.
 */
export function Badge({
  className,
  variant = "Default",
  size = "sm",
  label,
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      data-slot="gs-badge"
      data-variant={variant}
      data-size={size}
      className={cn(badgeVariants({ variant, size }), className)}
      {...props}
    >
      {label ?? children}
    </span>
  );
}

export { badgeVariants };
