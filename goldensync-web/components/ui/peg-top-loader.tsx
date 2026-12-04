"use client";

/*
 * From Uiverse.io by alexruix - https://uiverse.io/alexruix/fluffy-starfish-52
 * MIT License, Copyright (c) alexruix (Alex Ruiz)
 */

/**
 * WHAT: Animated 3x3 ripple grid loader adapted from Uiverse.io into a reusable React component.
 * HOW: Renders 9 staggered cells driven by scoped `.gs-ripple-loader` CSS keyframes in globals.css.
 * SCREEN: Used across all loading states, Suspense fallbacks, and full-page loading gates (centered, no visible text).
 * EDIT: Pass `label` for screen-reader accessibility or `className` for layout overrides.
 * KEEP: Preserves the original 9-cell structure, animation timings, colors, and MIT attribution above.
 * RISK: Low — visual loader only.
 */

import * as React from "react";

import { cn } from "@/lib/utils";

const CELL_DELAY_CLASSES = [
  "d-0",
  "d-1",
  "d-2",
  "d-1",
  "d-2",
  "d-2",
  "d-3",
  "d-3",
  "d-4",
] as const;

export interface PegTopLoaderProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Legacy prop kept for compatibility; unused by the 3x3 ripple grid. */
  fillColor?: string;
  /** Legacy prop kept for compatibility; unused by the 3x3 ripple grid. */
  shineColor?: string;
  /** Screen-reader label (defaults to "Loading"); never rendered visually. */
  label?: string;
}

export function RippleGridLoader({
  label = "Loading",
  className,
  ...props
}: PegTopLoaderProps) {
  return (
    <div
      role="status"
      aria-label={label}
      data-slot="gs-ripple-loader"
      className={cn("gs-ripple-loader", className)}
      {...props}
    >
      {CELL_DELAY_CLASSES.map((delayClass, index) => (
        <div
          key={index}
          aria-hidden="true"
          className={`gs-ripple-cell ${delayClass}`}
        />
      ))}
      <span className="sr-only">{label}</span>
    </div>
  );
}

/** Backwards-compatible export name used by existing callers across the app. */
export const PegTopLoader = RippleGridLoader;

// WHAT: Dead-center full-page/section loading wrapper — shows only the loader, no visible text. RISK: Low.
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
        "flex w-full items-center justify-center",
        fullScreen
          ? "bg-ambient fixed inset-0 z-50 min-h-dvh bg-bg-base"
          : "min-h-[calc(100dvh-6rem)] flex-1",
        className,
      )}
    >
      <RippleGridLoader label={label} />
    </div>
  );
}
