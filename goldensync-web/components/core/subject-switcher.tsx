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
    /* WHAT: Floating subject picker button in the sidebar. HOW: Uses .gs-float-btn so it matches all other floating sidebar buttons. RISK: Low */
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
        "gs-float-btn relative flex items-center rounded-[14px] border border-sidebar-border bg-white/10",
        "outline-none",
        collapsed
          ? "size-11 shrink-0 justify-center gap-0"
          : /* Expanded: same full-width row + size-9 tile as NavItem */
            "box-border h-auto min-h-11 w-full justify-start gap-space-2 px-space-2 py-space-2",
        !open &&
          !disabled &&
          "hover:border-sidebar-ring hover:bg-white/16",
        open &&
          !disabled &&
          "border-sidebar-primary bg-sidebar-primary text-sidebar-primary-foreground",
        "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sidebar-ring",
        disabled && "pointer-events-none opacity-40 shadow-none",
        className,
      )}
      {...props}
    >
      {/* Icon tile size-9 matches NavItem squircle */}
      <span
        className={cn(
          "relative flex size-9 shrink-0 items-center justify-center rounded-[10px] [&_svg]:size-5",
          open ? "bg-sidebar-primary-foreground/15" : "bg-sidebar-accent",
        )}
      >
        <BookMarked
          className={cn(
            "size-5",
            open
              ? "text-sidebar-primary-foreground"
              : "text-sidebar-foreground",
          )}
          aria-hidden
          strokeWidth={2}
        />
      </span>
      {!collapsed ? (
        <span className="flex min-w-0 flex-1 flex-col items-start gap-0 text-left">
          <span
            className={cn(
              "text-ui font-semibold antialiased whitespace-nowrap",
              open
                ? "text-sidebar-primary-foreground"
                : "text-sidebar-foreground",
            )}
          >
            {code}
          </span>
          {showTitle ? (
            <span
              className={cn(
                "w-full truncate text-ui-sm antialiased",
                open
                  ? "text-sidebar-primary-foreground/80"
                  : "text-sidebar-foreground/70",
              )}
            >
              {title}
            </span>
          ) : null}
        </span>
      ) : null}
      {!collapsed ? (
        <ChevronsUpDown
          className={cn(
            "size-4 shrink-0",
            open
              ? "text-sidebar-primary-foreground"
              : "text-sidebar-foreground/80",
          )}
          aria-hidden
          strokeWidth={2}
        />
      ) : null}
    </button>
  );
});
