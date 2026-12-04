"use client";

// WHAT: Single-line text field shell matching Figma Input (border, focus glow).
// SCREEN: Forms app-wide — pair with FormField for label/error.
// HOW: Base UI Input inside cva shell; aria-invalid triggers error border.
// KEEP: Focus/error rings; Compact is the system default (11px + light float).
// EDIT: inputShellVariants tokens here — screens pass size + className only.
// RISK: Medium — error border must not show before user interaction (see FormField).

/**
 * Input — Figma `Input` `8:84`.
 * UI-011: Size Desktop 44 / Mobile 48 / Compact 32 · states via CSS + aria-invalid.
 * Compact (default): light-float shell + text-ui. Desktop/Mobile keep solid bg-bg-subtle.
 */

import { Input as InputPrimitive } from "@base-ui/react/input";
import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";

import { FieldTooltip } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

// WHAT: Shared dark-tinted glass input box (14px corners, white text, light red #f87171 outline on error).
// EDIT: Adjust --glass-input-bg or --glass-input-border in globals.css to lighten/darken all inputs. RISK: Low
const inputShellVariants = cva(
  [
    "flex w-full min-w-0 items-center gap-space-2 overflow-hidden rounded-[12px]",
    "px-space-3",
    "border border-[var(--glass-input-border)] bg-[var(--glass-input-bg)] text-white",
    "transition-[border-color,box-shadow,background-color,opacity] duration-150 ease-out",
    "hover:border-white/40 hover:bg-[var(--glass-input-bg-hover)]",
    /* Focus / Active — crisp 2px focus outline */
    "focus-within:border-border-focus focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-border-focus",
    "focus-within:shadow-[0_0_0_3px_var(--focus-ring-glow)]",
    /* Error wins over hover/focus border color — light red outline */
    "has-[[data-slot=gs-input][aria-invalid=true]]:border-[#f87171]",
    "has-[[data-slot=gs-input][aria-invalid=true]]:shadow-[0_0_0_3px_rgba(248,113,113,0.32)]",
    "has-[[data-slot=gs-input][aria-invalid=true]]:focus-within:border-[#f87171]",
    "has-[[data-slot=gs-input][aria-invalid=true]]:focus-within:outline-[#f87171]",
    "has-[[data-slot=gs-input]:disabled]:pointer-events-none",
    "has-[[data-slot=gs-input]:disabled]:opacity-50",
  ].join(" "),
  {
    variants: {
      size: {
        Desktop: "h-10 min-h-10",
        Mobile: "h-11 min-h-11",
        Compact: "h-9 min-h-9 px-3",
      },
    },
    defaultVariants: {
      size: "Compact",
    },
  },
);

export type InputSize = NonNullable<
  VariantProps<typeof inputShellVariants>["size"]
>;

export interface InputProps
  extends Omit<React.ComponentProps<"input">, "size" | "className">,
    VariantProps<typeof inputShellVariants> {
  className?: string;
  /** Figma bool — show leading icon slot (decorative, pointer-events none). */
  hasLeadingIcon?: boolean;
  /** Figma bool — show trailing slot (e.g. password Eye toggle with its own aria-label). */
  hasTrailingIcon?: boolean;
  leadingIcon?: React.ReactNode;
  trailingIcon?: React.ReactNode;
  /** Sets aria-invalid for Error state styling. */
  invalid?: boolean;
  /** Optional override for the compact floating glass tooltip text (defaults to title / aria-label / placeholder). */
  tooltip?: string | null;
}

/**
 * GoldenSync Input shell + native field. Label/helper/error live on FormField.
 */
export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  function Input(
    {
      className,
      size = "Compact",
      hasLeadingIcon = false,
      hasTrailingIcon = false,
      leadingIcon,
      trailingIcon,
      invalid = false,
      disabled,
      tooltip,
      title,
      ...props
    },
    ref,
  ) {
    // WHAT: Auto-resolve compact floating glass tooltip text for every core Input across all screens.
    // HOW: Uses explicit tooltip prop, else title, aria-label, or placeholder; suppresses native browser title popup. RISK: Low
    const resolvedTooltip =
      tooltip === null
        ? null
        : (tooltip ?? title ?? props["aria-label"] ?? props.placeholder);

    return (
      <FieldTooltip tip={resolvedTooltip}>
        <div
          data-slot="gs-input-shell"
          data-size={size}
          className={cn(inputShellVariants({ size }), className)}
        >
          {hasLeadingIcon && leadingIcon ? (
            <span
              className="pointer-events-none size-4 shrink-0 text-text-muted [&_svg]:size-4"
              aria-hidden
              data-slot="gs-input-leading"
            >
              {leadingIcon}
            </span>
          ) : null}
          <InputPrimitive
            ref={ref}
            data-slot="gs-input"
            data-size={size}
            disabled={disabled}
            aria-invalid={invalid || undefined}
            className={cn(
              "min-w-0 flex-1 bg-transparent text-white outline-none [color-scheme:dark]",
              "placeholder:text-white/55",
              "disabled:cursor-not-allowed",
              "file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-white",
              size === "Compact"
                ? "text-ui antialiased placeholder:text-ui"
                : "text-base antialiased placeholder:text-base",
            )}
            {...props}
          />
          {hasTrailingIcon && trailingIcon ? (
            <span
              /* size-auto so text FieldHints fit; icons still sized via [&_svg] */
              className="flex shrink-0 items-center justify-center text-text-muted [&_svg]:size-4"
              data-slot="gs-input-trailing"
            >
              {trailingIcon}
            </span>
          ) : null}
        </div>
      </FieldTooltip>
    );
  },
);

export { inputShellVariants };
