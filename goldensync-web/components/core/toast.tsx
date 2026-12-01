"use client";

// WHAT: One toast card (Info/Success/Error) with icon, message, and dismiss.
// SCREEN: Rendered in stack by ToastHost bottom-right of viewport.
// HOW: Presentational only — duration and queue live in ToastHost / sonner.
// KEEP: User-visible strings from copy/ or parent; variant picks icon + border.
// EDIT: Visual tokens here — not auto-dismiss timing.
// RISK: Low

/**
 * Toast — transient notice (Figma `25:545`, UI-027).
 * Info|Success|Error · solid bg-overlay + border-strong. Auto-dismiss in host (sonner later).
 * Edit message strings in copy/.
 */

import { Check, CircleAlert, Info, X } from "lucide-react";
import * as React from "react";

import { Button } from "@/components/core/button";
import { cn } from "@/lib/utils";

export type ToastVariant = "Info" | "Success" | "Error";

const TOAST_ICON: Record<
  ToastVariant,
  { Icon: React.ElementType; className: string }
> = {
  Info: { Icon: Info, className: "text-accent-primary" },
  Success: { Icon: Check, className: "text-status-success" },
  Error: { Icon: CircleAlert, className: "text-status-error" },
};

export interface ToastProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: ToastVariant;
  message?: string;
  hasClose?: boolean;
  onClose?: () => void;
  /** Optional action (e.g. Undo after delete). */
  actionLabel?: string;
  onAction?: () => void;
}

/** Floating toast panel — host positions it; do not nest glass. */
export function Toast({
  className,
  variant = "Info",
  message = "You have been logged out.",
  hasClose = false,
  onClose,
  actionLabel,
  onAction,
  ...props
}: ToastProps) {
  const { Icon, className: iconClass } = TOAST_ICON[variant];

  return (
    <div
      role={variant === "Error" ? "alert" : "status"}
      data-slot="gs-toast"
      data-variant={variant}
      className={cn(
        "flex min-h-12 w-full max-w-[360px] items-center gap-space-3 rounded-xl",
        "border border-border-default bg-bg-elevated px-space-4 py-space-3 shadow-hover",
        "border-l-4",
        variant === "Success" && "border-l-status-success bg-tint-success-bg",
        variant === "Error" && "border-l-status-error bg-tint-error-bg",
        variant === "Info" && "border-l-status-info bg-brand-green-50 dark:bg-tint-accent-bg",
        className,
      )}
      {...props}
    >
      <Icon
        className={cn("size-5 shrink-0", iconClass)}
        aria-hidden
        strokeWidth={2}
      />
      <p className="min-w-0 flex-1 text-sm leading-5 font-medium text-text-primary">
        {message}
      </p>
      {actionLabel && onAction ? (
        <Button
          variant="Ghost"
          size="sm"
          className="shrink-0"
          onClick={onAction}
        >
          {actionLabel}
        </Button>
      ) : null}
      {(hasClose || variant === "Error") ? (
        <Button
          variant="IconOnly"
          size="md"
          aria-label="Dismiss notification"
          onClick={onClose}
        >
          <X className="size-6" aria-hidden />
        </Button>
      ) : null}
    </div>
  );
}
