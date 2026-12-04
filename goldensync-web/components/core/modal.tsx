"use client";

// WHAT: Dialog chrome — header (optional headerActions), scroll body, footer.
// SCREEN: Parent wraps with Backdrop + centering (see AddSubjectModal / Add Class).
// KEEP: Focus trap / Escape may live in host — this file is layout only.

/**
 * Modal — dialog shell (Figma `24:508`, UI-025).
 * Desktop glass-lg 640 (max 960) · Mobile full screen. No glass inside body (C8).
 * RULE: glass-lg uses solid bg-overlay so dialogs stay readable over dashboard.
 * Flow: focus trap + Escape close live in the host; this file is layout only.
 */

import { X } from "lucide-react";
import * as React from "react";

import { Button } from "@/components/core/button";
import { cn } from "@/lib/utils";

export type ModalVariant = "Desktop" | "Mobile";

export interface ModalProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: ModalVariant;
  title?: string;
  description?: string;
  hasDescription?: boolean;
  hasFooter?: boolean;
  hasTertiary?: boolean;
  footer?: React.ReactNode;
  /**
   * WHAT: Optional actions in the header top-right (before the close X).
   * SCREEN: e.g. Cancel + Save on Add Class.
   */
  headerActions?: React.ReactNode;
  onClose?: () => void;
}

/** Dialog panel — put form/upload bodies in children; edit copy in copy/. */
export function Modal({
  className,
  variant = "Desktop",
  title = "Dialog title",
  description = "Short description of what this dialog does.",
  hasDescription = true,
  hasFooter = true,
  hasTertiary = false,
  footer,
  headerActions,
  onClose,
  children,
  ...props
}: ModalProps) {
  const isMobile = variant === "Mobile";
  const titleId = React.useId();

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      data-slot="gs-modal"
      data-variant={variant}
      className={cn(
        "gs-glass gs-glass-overlay relative z-50 flex flex-col items-start overflow-hidden gs-overlay-in",
        /* WHAT: Fluid under Figma caps — full width until drawer/modal max. EDIT: --gs-drawer-max / --gs-modal-max in globals.css. RISK: Low */
        isMobile
          ? "gs-safe-modal h-full w-full max-w-[min(100%,var(--gs-drawer-max))] rounded-none border-0"
          : "w-full max-w-[min(100%,var(--gs-modal-max))] rounded-[24px]",
        className,
      )}
      {...props}
    >
      {/* WHAT: Single vertically centered modal header row so title, action buttons (Delete), and Close X share one baseline. RISK: Low. */}
      <div
        data-slot="gs-modal-header"
        className={cn(
          "relative flex w-full shrink-0 items-center justify-between gap-3 border-b border-border-subtle",
          isMobile ? "p-4" : "p-4 sm:p-6",
        )}
      >
        <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
          <h2
            id={titleId}
            className="text-heading-md text-text-primary"
          >
            {title}
          </h2>
          {hasDescription ? (
            <p className="w-full text-ui-sm text-text-muted">{description}</p>
          ) : null}
        </div>
        {/* WHAT: Header action buttons (e.g., Delete) and Close X share the same 44px height and 12px gap. RISK: Low. */}
        <div
          data-slot="gs-modal-header-actions"
          className="flex shrink-0 items-center gap-3"
        >
          {headerActions}
          <Button
            variant="IconOnly"
            size="md"
            aria-label="Close dialog"
            onClick={onClose}
            className="shrink-0"
          >
            <X className="size-5" aria-hidden />
          </Button>
        </div>
      </div>

      <div
        data-slot="gs-modal-body"
        className={cn(
          "relative min-h-0 w-full flex-1 overflow-x-clip overflow-y-auto",
          isMobile ? "p-4" : "p-4 sm:p-6",
        )}
      >
        {children ?? (
          <div className="flex w-full flex-col py-space-6">
            <p className="text-caption text-text-muted">Content slot</p>
          </div>
        )}
      </div>

      {hasFooter ? (
        <div
          data-slot="gs-modal-footer"
          className={cn(
            "relative flex w-full shrink-0 border-t border-border-subtle",
            isMobile
              ? "flex-col items-stretch gap-space-3 px-space-4 pt-space-4 pb-space-6"
              : "flex-col-reverse items-stretch gap-space-3 px-space-4 py-space-4 sm:flex-row sm:items-center sm:justify-end sm:px-space-6 [&>button]:w-full sm:[&>button]:w-auto",
          )}
        >
          {footer ?? (
            <>
              {hasTertiary ? (
                <Button
                  variant="Ghost"
                  size={isMobile ? "lg" : "md"}
                  className={isMobile ? "w-full" : undefined}
                >
                  Button
                </Button>
              ) : null}
              {!isMobile ? (
                <>
                  <Button variant="Secondary" size="md">
                    Button
                  </Button>
                  <Button variant="Primary" size="md">
                    Button
                  </Button>
                </>
              ) : (
                <>
                  <Button variant="Primary" size="lg" className="w-full">
                    Button
                  </Button>
                  <Button variant="Secondary" size="lg" className="w-full">
                    Button
                  </Button>
                </>
              )}
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}
