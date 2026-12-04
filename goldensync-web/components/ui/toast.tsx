"use client";

/**
 * WHAT: Global floating tinted glass Toast notifications powered by Base UI.
 * HOW: Any component calls `toast.add({ title, description, type, actionProps })` or `toast.promise(...)`;
 *      `<Toaster />` (mounted once in app/layout.tsx) listens to the shared manager and renders stacked toasts.
 * SCREEN: Mobile = full-width near bottom (above safe-area); Desktop = bottom-right floating stack; swipe down/right to dismiss.
 * EDIT: Change `timeout` (ms) or `limit` on Toast.Provider, or adjust status colors in STATUS_STYLES below.
 * KEEP: `toast` manager export and `<Toaster />` mount in app/layout.tsx so every page can show toasts.
 * RISK: Low — visual feedback only.
 */

import { Toast as BaseToast } from "@base-ui/react/toast";
import {
  AlertTriangle,
  CheckCircle2,
  CircleAlert,
  Info,
  Loader2,
  X,
} from "lucide-react";
import * as React from "react";

import { cn } from "@/lib/utils";

/** WHAT: Global toast manager. HOW: Call toast.add(), toast.close(), toast.update(), or toast.promise() anywhere. */
export const toast = BaseToast.createToastManager();

type ToastStatusType = "success" | "info" | "warning" | "error" | "loading";

const STATUS_STYLES: Record<
  ToastStatusType,
  { border: string; iconClass: string; Icon: React.ElementType }
> = {
  success: {
    border: "border-l-status-success",
    iconClass: "text-status-success",
    Icon: CheckCircle2,
  },
  info: {
    border: "border-l-brand-gold",
    iconClass: "text-brand-gold",
    Icon: Info,
  },
  warning: {
    border: "border-l-status-warning",
    iconClass: "text-status-warning",
    Icon: AlertTriangle,
  },
  error: {
    border: "border-l-status-error",
    iconClass: "text-status-error",
    Icon: CircleAlert,
  },
  loading: {
    border: "border-l-brand-gold",
    iconClass: "text-brand-gold animate-spin motion-reduce:animate-none",
    Icon: Loader2,
  },
};

function ToastList() {
  const { toasts } = BaseToast.useToastManager();

  return (
    <>
      {toasts.map((item) => {
        const typeKey = (
          item.type && item.type in STATUS_STYLES ? item.type : "info"
        ) as ToastStatusType;
        const { border, iconClass, Icon } = STATUS_STYLES[typeKey];

        return (
          <BaseToast.Root
            key={item.id}
            toast={item}
            swipeDirection={["down", "right"]}
            data-slot="gs-base-toast"
            data-type={typeKey}
            className={cn(
              "gs-glass gs-glass-overlay pointer-events-auto relative flex w-full items-start gap-space-3",
              "rounded-[24px] border-l-4 p-space-4 sm:p-space-5",
              "select-none touch-pan-y outline-none",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-focus",
              "transition-[transform,opacity] duration-200 ease-out motion-reduce:transition-none",
              "data-[starting-style]:translate-y-3 data-[starting-style]:opacity-0",
              "data-[ending-style]:translate-y-2 data-[ending-style]:opacity-0",
              border,
            )}
          >
            <Icon
              className={cn("mt-0.5 size-5 shrink-0", iconClass)}
              aria-hidden
              strokeWidth={2}
            />

            <BaseToast.Content className="flex min-w-0 flex-1 flex-col gap-space-1">
              {item.title ? (
                <BaseToast.Title className="text-sm font-bold leading-snug text-white">
                  {item.title}
                </BaseToast.Title>
              ) : null}
              {item.description ? (
                <BaseToast.Description className="text-sm font-normal leading-snug text-white/85">
                  {item.description}
                </BaseToast.Description>
              ) : null}
              {item.actionProps ? (
                <div className="mt-space-2 flex items-center gap-space-2">
                  <BaseToast.Action
                    {...item.actionProps}
                    className={cn(
                      "gs-float-btn inline-flex min-h-8 items-center justify-center rounded-[14px]",
                      "bg-white/14 px-space-3 py-1 text-sm font-medium text-white",
                      "hover:bg-white/22 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-focus",
                      item.actionProps.className,
                    )}
                  />
                </div>
              ) : null}
            </BaseToast.Content>

            <BaseToast.Close
              aria-label="Close notification"
              className={cn(
                "gs-float-btn inline-flex size-8 shrink-0 items-center justify-center rounded-[14px]",
                "bg-white/10 text-white/80 hover:bg-white/20 hover:text-white",
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-focus",
              )}
            >
              <X className="size-4" aria-hidden strokeWidth={2} />
            </BaseToast.Close>
          </BaseToast.Root>
        );
      })}
    </>
  );
}

/**
 * WHAT: Root toast host mounted once in app/layout.tsx.
 * SCREEN: Mobile = bottom full-width with safe-area padding; Desktop = bottom-right stack.
 */
export function Toaster() {
  return (
    <BaseToast.Provider toastManager={toast} timeout={4500} limit={3}>
      <BaseToast.Portal>
        <BaseToast.Viewport
          data-slot="gs-toast-viewport"
          aria-label="Notifications"
          className={cn(
            "pointer-events-none fixed inset-x-3 bottom-[max(1rem,env(safe-area-inset-bottom))] z-[100]",
            "flex max-h-[60dvh] flex-col gap-space-2 outline-none",
            "sm:left-auto sm:right-6 sm:bottom-6 sm:w-[380px]",
          )}
        >
          <ToastList />
        </BaseToast.Viewport>
      </BaseToast.Portal>
    </BaseToast.Provider>
  );
}
