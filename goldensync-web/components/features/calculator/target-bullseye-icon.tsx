// WHAT: Calculate-needed-scores glyph — concentric target + arrow to bullseye.
// HOW: Inline SVG (currentColor); not the reference PNG asset.
// SCREEN: Target grade planner action button. RISK: Low.

import * as React from "react";

import { cn } from "@/lib/utils";

type TargetBullseyeIconProps = React.SVGProps<SVGSVGElement>;

/** Target with arrow into the center — Lucide-sized (24 viewBox). */
export function TargetBullseyeIcon({
  className,
  ...props
}: TargetBullseyeIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
      className={cn("size-5 shrink-0", className)}
      {...props}
    >
      {/* Outer / mid rings */}
      <circle
        cx="11"
        cy="11"
        r="8.25"
        stroke="currentColor"
        strokeWidth="2.25"
      />
      <circle
        cx="11"
        cy="11"
        r="4.75"
        stroke="currentColor"
        strokeWidth="2.25"
      />
      {/* Bullseye */}
      <circle cx="11" cy="11" r="1.35" fill="currentColor" />
      {/* Arrow shaft — bottom-right into center */}
      <path
        d="M20.2 20.2 L12.35 12.35"
        stroke="currentColor"
        strokeWidth="2.15"
        strokeLinecap="round"
      />
      {/* Arrowhead at bullseye */}
      <path
        d="M12.35 12.35 L10.55 13.05 L11.65 10.55 Z"
        fill="currentColor"
      />
      {/* Fletching */}
      <path
        d="M18.55 18.55 L20.85 17.75 L20.05 20.05 Z"
        fill="currentColor"
      />
      <path
        d="M18.55 18.55 L17.75 20.85 L20.05 20.05 Z"
        fill="currentColor"
      />
    </svg>
  );
}
