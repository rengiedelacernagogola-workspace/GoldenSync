"use client";

/*
 * From Uiverse.io by andrew-manzyk - https://uiverse.io/andrew-manzyk/fast-vampirebat-53
 * MIT License, Copyright (c) andrew-manzyk (Andrew Manzyk)
 */

/**
 * WHAT: Animated 3-piece Peg Top Loader adapted from Uiverse.io into a reusable React component.
 * HOW: Renders three layered SVG peg tops driven by scoped `.gs-pegtop-loader` CSS keyframes in globals.css, with unique per-instance SVG `<defs>` IDs via React.useId().
 * SCREEN: Drop into loading states, Suspense fallbacks, or full-page loading gates.
 * EDIT: Pass `fillColor`, `shineColor`, `scale`, or `label` props to customize color/size/accessibility.
 * KEEP: Preserves the original animation timings, transforms, and MIT attribution above.
 * RISK: Low — visual loader only.
 */

import * as React from "react";

import { cn } from "@/lib/utils";

const PEGTOP_PATH =
  "M63,37c-6.7-4-4-27-13-27s-6.3,23-13,27-27,4-27,13,20.3,9,27,13,4,27,13,27,6.3-23,13-27,27-4,27-13-20.3-9-27-13Z";

export interface PegTopLoaderProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Primary fill color for the peg tops (defaults to original #5c3d99). */
  fillColor?: string;
  /** Drop-shadow glow color (defaults to original #5c3d9933). */
  shineColor?: string;
  /** Optional screen-reader label (defaults to "Loading"). */
  label?: string;
}

function PegTopSvg({
  className,
  idPrefix,
}: {
  className: string;
  idPrefix: string;
}) {
  const shineId = `${idPrefix}-shine`;
  const maskId = `${idPrefix}-mask`;
  const grad1Id = `${idPrefix}-g1`;
  const grad2Id = `${idPrefix}-g2`;
  const grad3Id = `${idPrefix}-g3`;
  const grad4Id = `${idPrefix}-g4`;
  const grad5Id = `${idPrefix}-g5`;

  return (
    <svg
      aria-hidden="true"
      focusable="false"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 100 100"
    >
      <defs>
        <filter id={shineId}>
          <feGaussianBlur stdDeviation="3" />
        </filter>
        <mask id={maskId}>
          <path d={PEGTOP_PATH} fill="white" />
        </mask>
        <radialGradient
          id={grad1Id}
          cx="50"
          cy="66"
          fx="50"
          fy="66"
          r="30"
          gradientTransform="translate(0 35) scale(1 0.5)"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="black" stopOpacity="0.3" />
          <stop offset="50%" stopColor="black" stopOpacity="0.1" />
          <stop offset="100%" stopColor="black" stopOpacity="0" />
        </radialGradient>
        <radialGradient
          id={grad2Id}
          cx="55"
          cy="20"
          fx="55"
          fy="20"
          r="30"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="white" stopOpacity="0.3" />
          <stop offset="50%" stopColor="white" stopOpacity="0.1" />
          <stop offset="100%" stopColor="white" stopOpacity="0" />
        </radialGradient>
        <radialGradient
          id={grad3Id}
          cx="85"
          cy="50"
          fx="85"
          fy="50"
          href={`#${grad2Id}`}
        />
        <radialGradient
          id={grad4Id}
          cx="50"
          cy="58"
          fx="50"
          fy="58"
          r="60"
          gradientTransform="translate(0 47) scale(1 0.2)"
          href={`#${grad3Id}`}
        />
        <linearGradient
          id={grad5Id}
          x1="50"
          y1="90"
          x2="50"
          y2="10"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="black" stopOpacity="0.2" />
          <stop offset="40%" stopColor="black" stopOpacity="0" />
        </linearGradient>
      </defs>
      <g>
        <path d={PEGTOP_PATH} fill="currentColor" />
        <path d={PEGTOP_PATH} fill={`url(#${grad1Id})`} />
        <path
          d={PEGTOP_PATH}
          fill="none"
          stroke="white"
          opacity="0.3"
          strokeWidth="3"
          filter={`url(#${shineId})`}
          mask={`url(#${maskId})`}
        />
        <path d={PEGTOP_PATH} fill={`url(#${grad2Id})`} />
        <path d={PEGTOP_PATH} fill={`url(#${grad3Id})`} />
        <path d={PEGTOP_PATH} fill={`url(#${grad4Id})`} />
        <path d={PEGTOP_PATH} fill={`url(#${grad5Id})`} />
      </g>
    </svg>
  );
}

export function PegTopLoader({
  fillColor,
  shineColor,
  label = "Loading",
  className,
  style,
  ...props
}: PegTopLoaderProps) {
  const uid = React.useId().replace(/:/g, "");

  return (
    <div
      role="status"
      aria-label={label}
      data-slot="gs-pegtop-loader"
      style={
        {
          ...(fillColor ? { "--gs-pegtop-fill": fillColor } : {}),
          ...(shineColor ? { "--gs-pegtop-shine": shineColor } : {}),
          ...style,
        } as React.CSSProperties
      }
      className={cn("gs-pegtop-loader", className)}
      {...props}
    >
      <PegTopSvg className="gs-pegtop-one" idPrefix={`${uid}-1`} />
      <PegTopSvg className="gs-pegtop-two" idPrefix={`${uid}-2`} />
      <PegTopSvg className="gs-pegtop-three" idPrefix={`${uid}-3`} />
      <span className="sr-only">{label}</span>
    </div>
  );
}

// WHAT: Centered full-page/section loading wrapper pairing PegTopLoader with a subtle caption. RISK: Low.
export function PageLoader({
  label = "Loading…",
  fullScreen = false,
  className,
}: {
  label?: string;
  fullScreen?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex w-full flex-col items-center justify-center gap-space-2 px-space-4 text-center",
        fullScreen ? "bg-ambient min-h-screen bg-bg-base" : "min-h-[40dvh]",
        className,
      )}
    >
      <PegTopLoader label={label} />
      <p className="text-body-sm text-text-muted">{label}</p>
    </div>
  );
}
