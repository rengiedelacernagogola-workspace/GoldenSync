"use client";

// WHAT: Shared click control — Primary (positive), Secondary (neutral), Destructive (negative), Ghost, IconOnly.
// KEEP: Change look via buttonVariants here; screens pass variant/size props only.
// HOW: Base UI primitive + class-variance-authority for variant classes.
// EDIT: Contrast + padding for unmistakably clickable CTAs; labels stay centered.
// RISK: Low — visual tokens only.

/**
 * Button — Figma `Button` `5:161`.
 * UI-010: Variant Primary|Secondary|Ghost|Destructive|IconOnly · Size sm 36 / md 44 / lg 52.
 * Hierarchy: Primary = highest contrast fill; Secondary = clear outline; Destructive = red outline.
 * Icons: Lucide/SVG glyphs default size-5 (20×20) for sm/md/lg — hit targets stay 36/44/52.
 * IconOnly: 44×44 tile (size-11) + size-6 glyph — matches shell nav chrome.
 */

import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { cva, type VariantProps } from "class-variance-authority";
import { Loader2 } from "lucide-react";
import * as React from "react";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  [
    "inline-flex shrink-0 items-center justify-center gap-space-1.5 text-center",
    "rounded-md font-medium whitespace-nowrap",
    "transition-[background-color,border-color,opacity,box-shadow] duration-150 ease-out",
    "outline-none select-none",
    "focus-visible:focus-ring",
    "disabled:pointer-events-none disabled:opacity-40",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0",
  ].join(" "),
  {
    variants: {
      variant: {
        /* Primary — green-700 / white; hover green-800; pressed emerald */
        Primary:
          "border border-accent-primary bg-accent-primary text-text-inverse shadow-[0_1px_2px_color-mix(in_srgb,var(--brand-emerald)_20%,transparent)] hover:bg-accent-primary-hover hover:border-accent-primary-hover active:bg-accent-primary-pressed active:border-accent-primary-pressed",
        /* Secondary — white, green-700 border, emerald text; hover green-50 */
        Secondary:
          "border border-accent-primary bg-bg-elevated text-text-primary shadow-[0_1px_2px_color-mix(in_srgb,var(--brand-emerald)_12%,transparent)] hover:bg-brand-green-50 hover:border-accent-primary active:bg-brand-green-50",
        /* Low-emphasis chrome */
        Ghost:
          "border border-transparent bg-transparent text-text-secondary hover:border-border-subtle hover:bg-surface-glass hover:text-text-primary active:bg-surface-glass-md",
        /* Destructive — red kept (approved exception) */
        Destructive:
          "border border-status-error bg-transparent text-status-error hover:bg-tint-error-bg active:bg-tint-error-hover",
        IconOnly:
          "border border-border-default bg-bg-subtle text-text-secondary hover:border-border-strong hover:bg-bg-muted hover:text-text-primary",
      },
      size: {
        /* Desktop small 32; default 40; large/touch primary 48 */
        sm: "h-8 min-h-8 px-space-3 text-ui [&_svg:not([class*='size-'])]:size-4",
        md: "h-10 min-h-10 px-space-4 text-ui [&_svg:not([class*='size-'])]:size-5 max-md:h-11 max-md:min-h-11",
        lg: "h-12 min-h-12 px-space-6 text-body-md [&_svg:not([class*='size-'])]:size-5",
      },
    },
    compoundVariants: [
      {
        variant: "IconOnly",
        size: "md",
        className:
          "size-11 min-h-11 min-w-11 rounded-[10px] px-0 [&_svg:not([class*='size-'])]:size-6",
      },
    ],
    defaultVariants: {
      variant: "Primary",
      size: "md",
    },
  },
);

export type ButtonVariant = NonNullable<
  VariantProps<typeof buttonVariants>["variant"]
>;
export type ButtonSize = NonNullable<VariantProps<typeof buttonVariants>["size"]>;

export interface ButtonProps
  extends Omit<ButtonPrimitive.Props, "className">,
    VariantProps<typeof buttonVariants> {
  className?: string;
  /** Figma bool hasLeadingIcon — reserves leading icon slot spacing when true. */
  hasLeadingIcon?: boolean;
  /** Shows spinner; keeps control width (Figma Loading state). */
  loading?: boolean;
  /** Required for IconOnly (aria-label from Figma). */
  "aria-label"?: string;
}

/**
 * GoldenSync Button — use from features; wraps Base UI for a11y.
 * Edit variants here for contrast/size; do not restyle in screens.
 */
export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(
    {
      className,
      variant = "Primary",
      size = "md",
      hasLeadingIcon = false,
      loading = false,
      disabled,
      children,
      ...props
    },
    ref,
  ) {
    const resolvedSize = variant === "IconOnly" ? "md" : size;
    // HOW: loading disables click and swaps children for spinner (width stays stable).
    const isDisabled = disabled || loading;

    return (
      <ButtonPrimitive
        ref={ref}
        data-slot="gs-button"
        data-variant={variant}
        data-size={resolvedSize}
        data-loading={loading ? "true" : undefined}
        data-has-leading-icon={hasLeadingIcon ? "true" : undefined}
        disabled={isDisabled}
        className={cn(
          buttonVariants({ variant, size: resolvedSize }),
          className,
        )}
        {...props}
      >
        {loading ? (
          <Loader2
            className="size-5 animate-spin"
            aria-hidden
            data-testid="button-spinner"
          />
        ) : (
          children
        )}
      </ButtonPrimitive>
    );
  },
);

export { buttonVariants };
