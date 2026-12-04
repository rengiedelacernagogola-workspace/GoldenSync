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

// WHAT: Shared glass button styles (14px rounded corners, 44px height, 20px centered icons, no vertical hover shift).
// EDIT: Change Primary/Secondary/Ghost/Destructive/IconOnly colors here to update all buttons app-wide. RISK: Low
const buttonVariants = cva(
  [
    "inline-flex shrink-0 items-center justify-center gap-2 text-center touch-manipulation",
    "rounded-[14px] font-medium whitespace-nowrap",
    "transition-[background-color,border-color,opacity,box-shadow,transform] duration-150 ease-out active:scale-[0.98]",
    "outline-none select-none",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-focus",
    "disabled:pointer-events-none disabled:opacity-45",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0",
  ].join(" "),
  {
    variants: {
      variant: {
        /* Primary — solid high-contrast brand green with glass highlight so it stands out */
        Primary:
          "border border-white/30 bg-accent-primary text-white shadow-[inset_0_1px_1px_rgba(255,255,255,0.35),0_6px_18px_rgba(0,0,0,0.28)] hover:bg-accent-primary-hover hover:border-white/45 active:bg-accent-primary-pressed",
        /* Secondary — tinted glass control (plain tint, no nested blur) */
        Secondary:
          "border border-white/25 bg-white/12 text-white shadow-[inset_0_1px_1px_rgba(255,255,255,0.25),0_4px_12px_rgba(0,0,0,0.2)] hover:bg-white/20 hover:border-white/40 active:bg-white/25",
        /* Low-emphasis chrome */
        Ghost:
          "border border-transparent bg-transparent text-text-secondary hover:border-white/18 hover:bg-white/10 hover:text-text-primary active:bg-white/16",
        /* Destructive — light red outline + tint */
        Destructive:
          "border border-[#f87171]/70 bg-[#f87171]/15 text-[#fecaca] hover:bg-[#f87171]/25 hover:border-[#f87171] active:bg-[#f87171]/35",
        IconOnly:
          "border border-white/22 bg-white/10 text-text-secondary hover:border-white/38 hover:bg-white/18 hover:text-text-primary active:bg-white/24",
      },
      size: {
        /* WHAT: Mobile-first touch targets (44px sm / 48px md on phones; compact 36px/44px on sm+). RISK: Low. */
        sm: "min-h-11 px-3.5 text-sm sm:h-9 sm:min-h-9 sm:px-3 [&_svg:not([class*='size-'])]:size-4",
        md: "min-h-12 px-5 text-sm sm:h-11 sm:min-h-11 sm:px-4 [&_svg:not([class*='size-'])]:size-5",
        lg: "h-12 min-h-12 px-6 text-body-md [&_svg:not([class*='size-'])]:size-5",
      },
    },
    compoundVariants: [
      {
        variant: "IconOnly",
        size: "md",
        className:
          "size-11 min-h-11 min-w-11 rounded-[14px] p-0 [&_svg]:size-5",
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
