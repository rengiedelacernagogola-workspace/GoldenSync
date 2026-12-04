"use client";

// WHAT: Multi-line text control with same border/focus tokens as Input.
// SCREEN: Long answers in forms (notes, descriptions).
// HOW: Native textarea + invalid prop maps to aria-invalid for error glow.
// KEEP: Min height and grow behavior; wrap in FormField for labels.
// EDIT: size Compact (default) = text-ui + light float. RISK: Low

/**
 * Textarea — Figma `Textarea` `11:50`.
 * UI-013: Compact (default) denser shell; Desktop keeps min-height 96 (space-24).
 */

import * as React from "react";

import { FieldTooltip } from "@/components/ui/tooltip";
import { compactFloatShellClass } from "@/lib/ui/compact-field";
import { cn } from "@/lib/utils";

export type TextareaSize = "Desktop" | "Compact";

export interface TextareaProps
  extends Omit<React.ComponentProps<"textarea">, "className" | "size"> {
  className?: string;
  /** Sets aria-invalid for Error state styling. */
  invalid?: boolean;
  /** Compact (default) = 11px + light float; Desktop = larger solid shell. */
  size?: TextareaSize;
  /** Optional override for the compact floating glass tooltip text (defaults to title / aria-label / placeholder). */
  tooltip?: string | null;
}

/**
 * GoldenSync Textarea — use under FormField for label / helper / error.
 */
export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  function Textarea(
    {
      className,
      invalid = false,
      disabled,
      rows = 3,
      size = "Compact",
      tooltip,
      title,
      ...props
    },
    ref,
  ) {
    const isCompact = size === "Compact";
    // WHAT: Auto-resolve compact floating glass tooltip text for every core Textarea across all screens.
    // HOW: Uses explicit tooltip prop, else title, aria-label, or placeholder; suppresses native browser title popup. RISK: Low
    const resolvedTooltip =
      tooltip === null
        ? null
        : (tooltip ?? title ?? props["aria-label"] ?? props.placeholder);

    return (
      <FieldTooltip tip={resolvedTooltip}>
        <textarea
          ref={ref}
          data-slot="gs-textarea"
          data-size={size}
          disabled={disabled}
          rows={rows}
          aria-invalid={invalid || undefined}
          className={cn(
            "w-full min-w-0 resize-y overflow-auto rounded-[14px] border border-[var(--glass-input-border)] bg-[var(--glass-input-bg)] text-white",
            "placeholder:text-white/60",
            "transition-[border-color,box-shadow,background-color,opacity] duration-150 ease-out",
            "hover:border-white/40 hover:bg-[var(--glass-input-bg-hover)]",
            "outline-none",
            "focus:border-border-focus focus:outline-2 focus:outline-offset-2 focus:outline-border-focus",
            "focus:shadow-[0_0_0_3px_var(--focus-ring-glow)]",
            "aria-invalid:border-[#f87171]",
            "aria-invalid:shadow-[0_0_0_3px_rgba(248,113,113,0.32)]",
            "aria-invalid:focus:border-[#f87171]",
            "disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50",
            isCompact
              ? cn(
                  "min-h-16 px-space-3 py-space-2 text-base antialiased placeholder:text-base",
                  compactFloatShellClass,
                )
              : "min-h-space-24 px-space-3 py-space-2 text-base",
            className,
          )}
          {...props}
        />
      </FieldTooltip>
    );
  },
);
