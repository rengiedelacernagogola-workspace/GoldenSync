"use client";

// WHAT: Button showing current subject code + title in sidebar / drawer.
// HOW: Parent sets `open` when popover is visible; collapsed mode shows icon.
// KEEP: Popover list is wired in SubjectSwitcherPopover — not in this file.
// SCREEN: Named "Subject Switcher" with BookMarked leading icon.
// EDIT: Empty hint is NOT on the button — only in the popover after click.

/**
 * SubjectSwitcher — opens the subject Popover (Figma `21:209`, UI-022).
 * Edit open/closed visuals here. Popover list + empty copy live with Popover wiring later.
 */

import { BookMarked, ChevronsUpDown } from "lucide-react";
import * as React from "react";

import { cn } from "@/lib/utils";

export const SUBJECT_SWITCHER_NAME = "Subject Switcher";

export interface SubjectSwitcherProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  code?: string;
  /** Subject title; omit/empty when no subject (no “add subjects” hint here). */
  title?: string;
  collapsed?: boolean;
  /** Popover open → Active look. */
  open?: boolean;
}

/** Trigger button for subject list; set `open` when the Popover is showing. */
export const SubjectSwitcher = React.forwardRef<
  HTMLButtonElement,
  SubjectSwitcherProps
>(function SubjectSwitcher(
  {
    className,
    code = SUBJECT_SWITCHER_NAME,
    title = "",
    collapsed = false,
    open = false,
    disabled = false,
    type = "button",
    ...props
  },
  ref,
) {
  const showTitle = Boolean(title?.trim());

  return (
    <button
      ref={ref}
      type={type}
      data-slot="gs-subject-switcher"
      data-collapsed={collapsed ? "true" : undefined}
      data-open={open ? "true" : undefined}
      disabled={disabled}
      aria-expanded={open}
      aria-haspopup="listbox"
      aria-label={SUBJECT_SWITCHER_NAME}
      className={cn(
        "relative flex items-center rounded-md border border-border-default bg-bg-subtle",
        "transition-[background-color,border-color,opacity] duration-150 ease-out outline-none",
        collapsed
          ? "size-11 shrink-0 justify-center gap-0"
          : "h-10 min-h-9 w-full justify-start gap-space-2 px-space-2.5 py-space-1.5",
        !open &&
          !disabled &&
          "hover:border-border-strong hover:bg-bg-muted",
        open &&
          !disabled &&
          "border-accent-glass-border bg-accent-glass-bg",
        "focus-visible:border-2 focus-visible:border-border-focus",
        disabled && "pointer-events-none opacity-40",
        className,
      )}
      {...props}
    >
      <BookMarked
        className={cn(
          "shrink-0 text-text-secondary",
          collapsed ? "size-5" : "size-4",
        )}
        aria-hidden
        strokeWidth={2}
      />
      {!collapsed ? (
        <span className="flex min-w-0 flex-1 flex-col items-start gap-0 text-left">
          <span className="text-ui font-semibold antialiased whitespace-nowrap text-text-primary">
            {code}
          </span>
          {showTitle ? (
            <span className="w-full truncate text-ui-sm antialiased text-text-muted">
              {title}
            </span>
          ) : null}
        </span>
      ) : null}
      {!collapsed ? (
        <ChevronsUpDown
          className="size-4 shrink-0 text-text-secondary"
          aria-hidden
          strokeWidth={2}
        />
      ) : null}
    </button>
  );
});
