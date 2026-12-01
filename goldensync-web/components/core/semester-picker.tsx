"use client";

// WHAT: Button showing active semester label; opens semester list popover.
// SCREEN: Top bar — phone = calendar only; sm+ = label + chevron.
// HOW: Presentational trigger; parent wraps with popover + list data.
// KEEP: Chevron indicates open state via aria-expanded from parent.
// EDIT: Trigger layout and calendar icon here — list in features/semester.
// RISK: Low

/**
 * SemesterPicker — top-bar semester trigger (Figma `33:80`, UI-041).
 * FLOW: Dashboard/Top bar → opens Popover Content=SemesterList. Active = open.
 */

import { CalendarDays, ChevronsUpDown } from "lucide-react";
import * as React from "react";

import { cn } from "@/lib/utils";

export interface SemesterPickerProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  label?: string;
  /** Open popover state (Figma Active). */
  open?: boolean;
  /** Compact trigger: calendar icon only at every breakpoint (no text/chevron). */
  iconOnly?: boolean;
}

/**
 * Semester select trigger — parent owns open + list (Menu/Popover).
 * Disabled uses opacity-40 + bg-subtle (plan EmptySubjects).
 */
export function SemesterPicker({
  className,
  label = "1st Semester AY 2026–2027",
  open = false,
  iconOnly = false,
  disabled = false,
  type = "button",
  ...props
}: SemesterPickerProps) {
  // WHAT: Always expose semester name to AT; icon-only UI on phone still needs a name.
  const buttonLabel = label;

  return (
    <button
      type={type}
      disabled={disabled}
      aria-haspopup="listbox"
      aria-expanded={open}
      aria-label={buttonLabel}
      title={buttonLabel}
      data-slot="gs-semester-picker"
      data-state={open ? "open" : "closed"}
      className={cn(
        "inline-flex min-h-11 max-w-full items-center gap-space-2",
        "rounded-md border outline-none",
        "transition-[background-color,border-color,opacity] duration-150 ease-out",
        "text-body-sm font-medium text-text-primary",
        "focus-visible:border-2 focus-visible:border-border-focus",
        "rounded-[10px]",
        /* Phone: icon tile; sm+ labeled width (parent className may override). */
        iconOnly
          ? "size-11 min-w-11 justify-center px-0 py-space-2"
          : "size-11 min-w-11 justify-center px-0 py-space-2 sm:h-11 sm:w-auto sm:min-w-0 sm:justify-start sm:px-space-3",
        disabled
          ? "cursor-not-allowed border-border-default bg-bg-subtle opacity-40"
          : open
            ? "border-accent-glass-border bg-accent-glass-bg"
            : "border-border-default bg-bg-subtle hover:border-border-strong hover:bg-bg-muted",
        className,
      )}
      {...props}
    >
      <CalendarDays
        aria-hidden
        className="size-6 shrink-0 text-text-secondary"
        strokeWidth={2}
      />
      {!iconOnly ? (
        // WHAT: Hide name + chevron below sm so only the calendar shows on phone.
        <span className="hidden min-w-0 flex-1 items-center gap-space-2 sm:flex">
          <span className="min-w-0 flex-1 truncate text-left">{label}</span>
          <ChevronsUpDown
            aria-hidden
            className="size-5 shrink-0 text-text-muted"
            strokeWidth={2}
          />
        </span>
      ) : null}
    </button>
  );
}
