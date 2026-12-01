"use client";

/**
 * NavItem — one sidebar link (Figma `19:222`, UI-021).
 * Polish: emerald sidebar — white/muted labels; active = gold fill + emerald text.
 * Drawer density: Messenger-style squircle icon tile + larger label (phone POV).
 */

import { LayoutDashboard } from "lucide-react";
import * as React from "react";

import { cn } from "@/lib/utils";

export interface NavItemProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  label?: string;
  icon?: React.ReactNode;
  /** Figma Collapsed=True — icon only; label via aria-label / Tooltip later. */
  collapsed?: boolean;
  /** Current page (Active state). */
  active?: boolean;
  /** Phone drawer density — squircle tile + larger label. Desktop stays `default`. */
  density?: "default" | "drawer";
}

/** Renders a nav button; collapsed shows icon only (Tooltip later). */
export const NavItem = React.forwardRef<HTMLButtonElement, NavItemProps>(
  function NavItem(
    {
      className,
      label = "Home",
      icon,
      collapsed = false,
      active = false,
      disabled = false,
      density = "default",
      type = "button",
      ...props
    },
    ref,
  ) {
    const isDrawer = density === "drawer" && !collapsed;

    const iconNode = icon ?? (
      <LayoutDashboard className="size-5" aria-hidden strokeWidth={2} />
    );

    return (
      <button
        ref={ref}
        type={type}
        data-slot="gs-nav-item"
        data-collapsed={collapsed ? "true" : undefined}
        data-active={active ? "true" : undefined}
        data-density={isDrawer ? "drawer" : undefined}
        disabled={disabled}
        aria-current={active ? "page" : undefined}
        aria-label={collapsed ? label : undefined}
        aria-disabled={disabled || undefined}
        className={cn(
          "relative flex items-center rounded-md",
          "antialiased",
          "transition-[background-color,border-color,color] duration-150 ease-out",
          "outline-none select-none",
          isDrawer
            ? "w-full justify-start gap-space-3 px-space-2 py-space-3 text-base font-normal"
            : cn(
                "text-ui",
                collapsed
                  ? "size-11 shrink-0 justify-center gap-0 px-0"
                  : /* Expanded: room for size-9 icon tile (same as drawer) */
                    "box-border w-full min-h-11 justify-start gap-space-2 px-space-2 py-space-2",
              ),
          /* Default on emerald sidebar */
          !active &&
            !disabled &&
            "text-sidebar-foreground/85 [&_svg]:text-sidebar-foreground",
          /* Hover → emerald-90 */
          !active &&
            !disabled &&
            "hover:bg-sidebar-accent hover:text-sidebar-foreground",
          /* Active — gold fill, emerald text */
          active &&
            !disabled &&
            "bg-sidebar-primary text-sidebar-primary-foreground [&_svg]:text-sidebar-primary-foreground",
          /* Focus — gold ring on dark chrome */
          "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sidebar-ring",
          /* Disabled */
          disabled &&
            "pointer-events-none text-sidebar-foreground/40 [&_svg]:text-sidebar-foreground/40",
          className,
        )}
        {...props}
      >
        {/* WHAT: size-9 squircle tile — same hit size for drawer + expanded + collapsed. */}
        <span
          className={cn(
            "relative flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-sidebar-accent [&_svg]:size-5 [&_svg]:text-inherit",
            active && !disabled && "bg-sidebar-primary-foreground/15",
            disabled && "opacity-60",
          )}
        >
          {iconNode}
        </span>
        {!collapsed ? (
          <span
            className={cn(
              "min-w-0 flex-1 overflow-hidden text-left text-ellipsis [display:-webkit-box] [-webkit-box-orient:vertical] [-webkit-line-clamp:2]",
              isDrawer ? "text-base font-normal leading-snug" : "text-ui",
            )}
          >
            {label}
          </span>
        ) : null}
        {active && !disabled ? (
          <span
            aria-hidden
            data-slot="gs-nav-item-active-indicator"
            className={cn(
              "absolute top-1/2 left-0 -translate-y-1/2 rounded-full bg-sidebar-primary-foreground",
              isDrawer ? "h-5 w-0.5" : "h-5 w-0.5",
            )}
          />
        ) : null}
      </button>
    );
  },
);
