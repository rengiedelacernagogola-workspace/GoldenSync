// WHAT: Container panel for MenuItem / choice rows — choice-wheel or plain surface.
// SCREEN: Option pickers (choices) + feed/editor panels (surface).
// HOW: variant="choices" → shared rolling wheel chrome; variant="surface" → plain glass shell.
// KEEP: Positioning handled by parent popover — Menu is layout only.
// EDIT: Padding and border tokens here; wheel CSS in globals.css.
// RISK: Low

/**
 * Menu — floating list shell (Figma `26:238`, UI-032).
 * Use variant="choices" for select-like option lists (phone + desktop).
 */

import * as React from "react";

import { cn } from "@/lib/utils";

export interface MenuProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Accessible name for the menu. */
  "aria-label"?: string;
  /**
   * choices — rolling outlined option wheel (Select-like).
   * surface — plain glass panel (notifications, score editor).
   * filter — compact floating black-tint choice panel (app-wide filters).
   */
  variant?: "choices" | "surface" | "filter";
}

/** Menu panel — host positions under the trigger. */
export function Menu({
  className,
  children,
  "aria-label": ariaLabel = "Menu",
  variant = "choices",
  ...props
}: MenuProps) {
  const isChoices = variant === "choices";
  const isFilter = variant === "filter";

  return (
    <div
      role="menu"
      aria-label={ariaLabel}
      data-slot="gs-menu"
      data-variant={variant}
      className={cn(
        isFilter
          ? "gs-filter-menu shrink-0"
          : cn(
              "gs-glass gs-glass-overlay ring-1 ring-white/15",
              "bg-[color-mix(in_srgb,var(--bg-overlay)_78%,transparent)] ![backdrop-filter:blur(18px)_saturate(140%)] ![-webkit-backdrop-filter:blur(18px)_saturate(140%)] !shadow-none",
              isChoices
                ? "gs-choice-wheel gs-choice-wheel-list min-w-[200px] rounded-[18px] shrink-0"
                : "flex max-h-[7.25rem] min-w-[200px] flex-col gap-1.5 overflow-y-auto overscroll-contain rounded-[20px] p-1.5",
            ),
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

/** Alias for subject-switcher / floating panels that share Menu chrome. */
export function Popover({
  variant = "choices",
  ...props
}: MenuProps) {
  return <Menu data-slot="gs-popover" variant={variant} {...props} />;
}
