"use client";

/**
 * WHAT: Displays images, videos, or media content inside a fixed width-to-height ratio.
 * HOW: Sets a CSS custom property (--ratio) on a relative container using Tailwind's aspect-(--ratio) utility.
 * SCREEN: Keeps media cards, thumbnails, and logos from stretching or squishing on any screen size.
 * EDIT: Pass ratio={16 / 9}, ratio={1 / 1}, or ratio={9 / 16}, plus any className for rounding or sizing.
 * KEEP: data-slot="aspect-ratio" and the --ratio CSS variable so Tailwind calculates the height automatically.
 * RISK: Low — layout wrapper only.
 */

import * as React from "react";

import { cn } from "@/lib/utils";

function AspectRatio({
  ratio,
  className,
  style,
  ...props
}: React.ComponentProps<"div"> & { ratio: number }) {
  return (
    <div
      data-slot="aspect-ratio"
      style={
        {
          ...style,
          "--ratio": ratio,
        } as React.CSSProperties
      }
      className={cn("relative aspect-(--ratio) w-full overflow-hidden", className)}
      {...props}
    />
  );
}

export { AspectRatio };
