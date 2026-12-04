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
  /** Center the modal title and description horizontally in the header. */
  centerHeader?: boolean;
  onClose?: () => void;
}

/** Dialog panel — put form/upload bodies in children; edit copy in copy/. */
export function Modal({
  className,
  variant = "Desktop",
  title = "Dialog title",
  description,
  hasDescription = true,
  hasFooter = true,
  hasTertiary = false,
  footer,
  headerActions,
  centerHeader,
  onClose,
  children,
  ...props
}: ModalProps) {
  const isMobile = variant === "Mobile";
  const isCentered = centerHeader ?? !headerActions;
  const titleId = React.useId();

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      data-slot="gs-modal"
      data-variant={variant}
      className={cn(
        "gs-glass gs-glass-overlay relative z-50 flex max-h-[min(90dvh,760px)] w-full flex-col items-start overflow-hidden rounded-[24px] gs-overlay-in",
        /* WHAT: Fluid under Figma caps — full width until drawer/modal max; bounded height so header & footer stay visible and body scrolls on phone. RISK: Low */
        isMobile
          ? "gs-safe-modal max-w-[min(100%,var(--gs-modal-max))]"
          : "max-w-[min(100%,var(--gs-modal-max))]",
        className,
      )}
      {...props}
    >
      {/* WHAT: Single vertically centered modal header row so title, action buttons (Delete), and Close X share one baseline. RISK: Low. */}
      <div
        data-slot="gs-modal-header"
        className={cn(
          "relative flex w-full shrink-0 items-center gap-3 border-b border-border-subtle",
          isCentered ? "justify-center" : "justify-between",
          isMobile ? "px-4 py-3" : "px-4 py-3 sm:px-5 sm:py-3.5",
        )}
      >
        <div
          className={cn(
            "flex min-w-0 flex-1 flex-col gap-0.5",
            isCentered
              ? headerActions
                ? "items-center px-20 text-center"
                : "items-center px-11 text-center"
              : "items-start",
          )}
        >
          <h2
            id={titleId}
            className="text-heading-md font-semibold text-text-primary"
          >
            {title}
          </h2>
          {hasDescription && description ? (
            <p className="w-full text-caption text-text-secondary">
              {description}
            </p>
          ) : null}
        </div>
        {/* WHAT: Header action buttons (e.g., Delete) and Close X share the same 44px height and 12px gap. RISK: Low. */}
        <div
          data-slot="gs-modal-header-actions"
          className={cn(
            "flex shrink-0 items-center gap-2",
            isCentered &&
              "absolute right-4 top-1/2 -translate-y-1/2 sm:right-5",
          )}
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
          "relative min-h-0 w-full flex-1 overflow-x-clip overflow-y-auto overscroll-contain",
          isMobile ? "p-3.5" : "p-4 sm:p-5",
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
            "flex-row items-center justify-end gap-2.5 px-4 py-3 sm:gap-3 sm:px-5 sm:py-3.5 [&>button]:flex-1 sm:[&>button]:flex-none",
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
