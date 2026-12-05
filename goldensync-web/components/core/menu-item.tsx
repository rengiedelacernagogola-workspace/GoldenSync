"use client";

// WHAT: One clickable row inside Menu — outlined choice, centered label, green check when selected.
// SCREEN: Notification actions, overflow menus, any Menu list.
// HOW: button element; selection shows status-success check (same as Select wheel).
// KEEP: Use inside Menu for consistent hit area.
// EDIT: Row height and state colors here / globals .gs-choice-row.
// RISK: Low

/**
 * MenuItem — one row in Menu / Popover lists (Figma `26:166`, UI-032).
 * Matches system choice-wheel design on desktop + phone.
 */

import { Check } from "lucide-react";
import * as React from "react";

import { cn } from "@/lib/utils";

export interface MenuItemProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  label: string;
  icon?: React.ReactNode;
  selected?: boolean;
  destructive?: boolean;
}

/** List row action — used by subject switcher Popover and overflow menus. */
export const MenuItem = React.forwardRef<HTMLButtonElement, MenuItemProps>(
  function MenuItem(
    {
      className,
      label,
      icon,
      selected = false,
      destructive = false,
      disabled = false,
      type = "button",
      ...props
    },
    ref,
  ) {
    return (
      <button
        ref={ref}
        type={type}
        role="menuitem"
        disabled={disabled}
        data-slot="gs-menu-item"
        data-selected={selected ? "true" : undefined}
        aria-selected={selected || undefined}
        className={cn(
          "gs-choice-row relative flex w-full min-h-9 items-center justify-center gap-space-1.5 rounded-[12px] px-8 py-2",
          "text-center text-ui outline-none",
          selected && "text-text-primary",
          !selected && !destructive && "text-text-secondary/85",
          destructive && "text-status-error",
          disabled && "pointer-events-none opacity-40",
          className,
        )}
        {...props}
      >
        {icon ? (
          <span className="flex size-4 shrink-0 items-center justify-center [&_svg]:size-4">
            {icon}
          </span>
        ) : null}
        <span className="min-w-0 flex-1 truncate text-center">{label}</span>
        {selected ? (
          <Check
            aria-hidden
            className="pointer-events-none absolute right-2 size-4 text-status-success"
            strokeWidth={3}
          />
        ) : null}
      </button>
    );
  },
);
