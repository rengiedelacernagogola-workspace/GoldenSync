"use client";

/**
 * NavItem — one sidebar link (Figma `19:222`, UI-021).
 * Polish: default muted glass; hover/active = darker tint + gold glowing text (sidebar only).
 * Drawer density: Messenger-style squircle icon tile + larger label (phone POV).
 */

import { LayoutDashboard } from "lucide-react";
import * as React from "react";

import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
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

    const buttonEl = (
      /* WHAT: Sidebar nav control — darker glass + gold glow on hover/active (no gold fill). RISK: Low */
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
          "gs-float-btn gs-sidebar-action relative flex items-center rounded-[14px]",
          "antialiased outline-none select-none",
          isDrawer
            ? "w-full justify-start gap-space-3 px-space-2 py-space-3 text-base font-normal"
            : cn(
                "text-ui",
                collapsed
                  ? "size-11 shrink-0 justify-center gap-0 px-0"
                  : "box-border w-full min-h-11 justify-start gap-space-2 px-space-2 py-space-2",
              ),
          !disabled &&
            "border-white/12 bg-white/8 text-sidebar-foreground/90 [&_svg]:text-sidebar-foreground",
          "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sidebar-ring",
          disabled &&
            "pointer-events-none bg-white/5 text-sidebar-foreground/40 shadow-none [&_svg]:text-sidebar-foreground/40",
          className,
        )}
        {...props}
      >
        <span
          className={cn(
            "relative flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-black/20 [&_svg]:size-5 [&_svg]:text-inherit",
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
            className="absolute top-1/2 left-0 h-5 w-0.5 -translate-y-1/2 rounded-full bg-brand-gold shadow-[0_0_8px_color-mix(in_srgb,var(--brand-gold)_70%,transparent)]"
          />
        ) : null}
      </button>
    );

    if (!collapsed || !label) {
      return buttonEl;
    }

    return (
      <Tooltip>
        <TooltipTrigger render={buttonEl} />
        <TooltipContent side="right" sideOffset={10}>
          {label}
        </TooltipContent>
      </Tooltip>
    );
  },
);
