"use client";

/**
 * WHAT: Floating tinted glass AlertDialog built on Base UI, plus the shared DeleteConfirmDialog used across the whole app.
 * HOW: Renders inside a Portal with a full-screen fixed flex wrapper so no parent transform or filter can break centering.
 * SCREEN: Centered tinted glass modal (28px padding, 24px radius, #ff8a8a title, #e4e6e8 message, highlighted item name, 44px Cancel + #c62828 Delete buttons).
 * EDIT: Adjust colors, spacing, or button styles here to update every confirmation dialog system-wide.
 * KEEP: Fixed portal flex wrapper, focus on Cancel, Esc to cancel, and focus trapping via Base UI AlertDialog.
 * RISK: Low — visual and confirmation layer only; callers run their own delete logic in onConfirm.
 */

import { AlertDialog as AlertDialogPrimitive } from "@base-ui/react/alert-dialog";
import { Trash2 } from "lucide-react";
import * as React from "react";

import { cn } from "@/lib/utils";

function AlertDialog({ ...props }: AlertDialogPrimitive.Root.Props) {
  return <AlertDialogPrimitive.Root data-slot="alert-dialog" {...props} />;
}

function AlertDialogTrigger({ ...props }: AlertDialogPrimitive.Trigger.Props) {
  return (
    <AlertDialogPrimitive.Trigger data-slot="alert-dialog-trigger" {...props} />
  );
}

function AlertDialogPortal({ ...props }: AlertDialogPrimitive.Portal.Props) {
  return (
    <AlertDialogPrimitive.Portal data-slot="alert-dialog-portal" {...props} />
  );
}

function AlertDialogBackdrop({
  className,
  ...props
}: AlertDialogPrimitive.Backdrop.Props) {
  return (
    <AlertDialogPrimitive.Backdrop
      data-slot="alert-dialog-backdrop"
      className={cn(
        "gs-overlay-backdrop fixed inset-0 z-[120]",
        "transition-opacity duration-150 ease-out motion-reduce:transition-none",
        "data-[starting-style]:opacity-0 data-[ending-style]:opacity-0",
        className,
      )}
      {...props}
    />
  );
}

/**
 * WHAT: Centered floating tinted glass dialog box inside a full-screen fixed flex wrapper.
 * HOW: Uses a Portal + fixed inset-0 flex centering so the modal stays dead-center even while the page scrolls.
 * KEEP: w-[min(440px,calc(100%-32px))], max-h-[90vh] overflow-y-auto, p-[28px], rounded-[24px]. RISK: Low.
 */
function AlertDialogContent({
  className,
  size = "default",
  children,
  ...props
}: AlertDialogPrimitive.Popup.Props & {
  size?: "default" | "sm";
}) {
  return (
    <AlertDialogPortal>
      <AlertDialogBackdrop />
      <div className="gs-safe-modal pointer-events-none fixed inset-0 z-[121] flex items-center justify-center">
        <AlertDialogPrimitive.Popup
          data-slot="alert-dialog-content"
          data-size={size}
          className={cn(
            "gs-glass gs-glass-overlay pointer-events-auto relative z-[121] flex max-h-[90vh] w-[min(440px,calc(100%-32px))] flex-col overflow-y-auto",
            "rounded-[24px] border border-[var(--glass-border)] p-[28px] text-center text-white",
            "shadow-[0_24px_64px_rgba(0,0,0,0.52)] outline-none",
            "transition-[transform,opacity] duration-150 ease-out motion-reduce:transition-none",
            "data-[starting-style]:scale-95 data-[starting-style]:opacity-0",
            "data-[ending-style]:scale-95 data-[ending-style]:opacity-0",
            className,
          )}
          {...props}
        >
          {children}
        </AlertDialogPrimitive.Popup>
      </div>
    </AlertDialogPortal>
  );
}

function AlertDialogHeader({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-dialog-header"
      className={cn("flex flex-col items-center text-center", className)}
      {...props}
    />
  );
}

function AlertDialogMedia({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-dialog-media"
      className={cn(
        "mb-3 flex size-10 shrink-0 items-center justify-center rounded-[14px]",
        "border border-[#f87171]/55 bg-[#f87171]/15 text-[#fca5a5]",
        "shadow-[0_0_0_1px_rgba(248,113,113,0.25)]",
        className,
      )}
      {...props}
    />
  );
}

function AlertDialogTitle({
  className,
  ...props
}: AlertDialogPrimitive.Title.Props) {
  return (
    <AlertDialogPrimitive.Title
      data-slot="alert-dialog-title"
      className={cn(
        "mb-[12px] text-center font-display text-[22px] font-bold leading-tight tracking-tight text-[#ff8a8a]",
        className,
      )}
      {...props}
    />
  );
}

function AlertDialogDescription({
  className,
  ...props
}: AlertDialogPrimitive.Description.Props) {
  return (
    <AlertDialogPrimitive.Description
      data-slot="alert-dialog-description"
      className={cn(
        "text-center text-[16px] leading-[1.6] text-[#e4e6e8]",
        className,
      )}
      {...props}
    />
  );
}

function AlertDialogFooter({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-dialog-footer"
      className={cn(
        "mt-[28px] flex flex-row items-center justify-center gap-[12px]",
        "max-[399px]:flex-col-reverse max-[399px]:items-stretch",
        className,
      )}
      {...props}
    />
  );
}

const AlertDialogCancel = React.forwardRef<
  HTMLButtonElement,
  AlertDialogPrimitive.Close.Props
>(function AlertDialogCancel({ className, ...props }, ref) {
  return (
    <AlertDialogPrimitive.Close
      ref={ref}
      data-slot="alert-dialog-cancel"
      className={cn(
        "gs-float-btn inline-flex h-[44px] min-h-[44px] items-center justify-center rounded-[14px] px-5 text-[15px] font-medium text-white",
        "border border-[var(--glass-border)] bg-white/10 transition-colors hover:bg-white/18",
        "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-focus",
        "disabled:pointer-events-none disabled:opacity-50",
        "max-[399px]:w-full",
        className,
      )}
      {...props}
    />
  );
});

function AlertDialogAction({
  className,
  variant = "destructive",
  ...props
}: React.ComponentProps<"button"> & {
  variant?: "destructive" | "default";
}) {
  return (
    <button
      type="button"
      data-slot="alert-dialog-action"
      className={cn(
        "inline-flex h-[44px] min-h-[44px] items-center justify-center gap-1.5 rounded-[14px] px-5 text-[15px] font-semibold transition-colors",
        "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-focus",
        "disabled:pointer-events-none disabled:opacity-50",
        "max-[399px]:w-full",
        variant === "destructive"
          ? "border border-[#e53935]/70 bg-[#c62828] text-white hover:bg-[#b71c1c]"
          : "border border-white/25 bg-white/15 text-white hover:bg-white/25",
        className,
      )}
      {...props}
    />
  );
}

/**
 * WHAT: Highlights a quoted dynamic item name (such as “CSC 106”) inside a delete confirmation message.
 * HOW: Splits string messages on curly quotes (“…”) and wraps each quoted name in a soft red badge that wraps cleanly.
 * SCREEN: Bold #ff9d9d text on rgba(255,80,80,.16), 1px 6px padding, 6px radius. RISK: Low.
 */
function formatDeleteDescription(description: React.ReactNode): React.ReactNode {
  if (typeof description !== "string") return description;
  const parts = description.split(/(“[^”]+”)/g);
  if (parts.length === 1) return description;

  return parts.map((part, index) => {
    if (part.startsWith("“") && part.endsWith("”") && part.length > 2) {
      return (
        <span
          key={index}
          className="inline-block max-w-full break-words rounded-[6px] bg-[rgba(255,80,80,0.16)] px-[6px] py-[1px] font-bold text-[#ff9d9d]"
        >
          {part.slice(1, -1)}
        </span>
      );
    }
    return <React.Fragment key={index}>{part}</React.Fragment>;
  });
}

export interface DeleteConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: string;
  description?: React.ReactNode;
  confirmLabel?: string;
  /** Label while busy (e.g. Archiving…). Defaults to Deleting… */
  busyLabel?: string;
  cancelLabel?: string;
  busy?: boolean;
  size?: "default" | "sm";
  /** Optional: show the trash icon badge above the title. Off by default. */
  showIcon?: boolean;
  onConfirm: () => void | Promise<void>;
}

/**
 * WHAT: Standard floating glass delete confirmation dialog used across the entire GoldenSync app.
 * HOW: Focus starts on Cancel (initialFocus), Esc cancels, and Confirm shows busyLabel while disabled.
 * SCREEN: Centered tinted glass modal without trash icon box by default, #ff8a8a title, #e4e6e8 text, Cancel + #c62828 Delete buttons.
 * RISK: Low — confirmation UI only.
 */
function DeleteConfirmDialog({
  open,
  onOpenChange,
  title = "Delete this item?",
  description = "This action cannot be undone.",
  confirmLabel = "Delete",
  busyLabel = "Deleting…",
  cancelLabel = "Cancel",
  busy = false,
  size = "default",
  showIcon = false,
  onConfirm,
}: DeleteConfirmDialogProps) {
  const cancelRef = React.useRef<HTMLButtonElement>(null);

  const handleConfirm = async () => {
    try {
      await onConfirm();
      onOpenChange(false);
    } catch {
      /* Caller shows error; keep dialog open while busy clears. */
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent size={size} initialFocus={cancelRef}>
        <AlertDialogHeader>
          {showIcon ? (
            <AlertDialogMedia>
              <Trash2 className="size-4 text-status-error" aria-hidden />
            </AlertDialogMedia>
          ) : null}
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>
            {formatDeleteDescription(description)}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel ref={cancelRef} disabled={busy}>
            {cancelLabel}
          </AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={busy}
            onClick={() => void handleConfirm()}
          >
            {busy ? busyLabel : confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export {
  AlertDialog,
  AlertDialogAction,
  AlertDialogBackdrop,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogPortal,
  AlertDialogTitle,
  AlertDialogTrigger,
  DeleteConfirmDialog,
};
