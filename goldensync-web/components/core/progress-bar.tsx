// WHAT: Horizontal bar showing 0–100% completion.
// SCREEN: Checklist headers and anywhere a thin/thick bar is needed.
// HOW: Inner fill width = value%; gold when passed, red when not.
// KEEP: Pass value from parent; sizes 4px or 8px height only.
// EDIT: Track/fill colors here.
// RISK: Low

/**
 * ProgressBar — determinate bar (Figma `27:27`, UI-033).
 * Size 4|8. Value 0–100. Gold fill when passed; red when not.
 */

import * as React from "react";

import { cn } from "@/lib/utils";

export type ProgressBarSize = 4 | 8;

export interface ProgressBarProps extends React.HTMLAttributes<HTMLDivElement> {
  value?: number;
  size?: ProgressBarSize;
  /** Explicit pass state; defaults to value >= 100. */
  passed?: boolean;
}

/** Clamps value 0–100; gold fill when passed, red when not. */
export function ProgressBar({
  className,
  value = 0,
  size = 8,
  passed,
  ...props
}: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, value));
  const isPassed = passed ?? clamped >= 100;

  return (
    <div
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      data-slot="gs-progress-bar"
      data-size={size}
      data-passed={isPassed ? "true" : "false"}
      className={cn(
        "flex w-full overflow-hidden rounded-full bg-bg-subtle",
        size === 4 ? "h-1" : "h-2",
        className,
      )}
      {...props}
    >
      <div
        data-slot="gs-progress-bar-fill"
        className={cn(
          "gs-progress-fill h-full rounded-full transition-[width,background-color] duration-200",
          isPassed ? "bg-brand-gold" : "bg-status-error",
        )}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}
