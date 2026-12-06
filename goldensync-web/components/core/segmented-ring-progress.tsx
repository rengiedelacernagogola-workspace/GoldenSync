"use client";

// WHAT: Continuous donut progress ring for SubjectCard (center %).
// SCREEN: Dashboard subject tiles.
// HOW: SVG track + arc; color by band ≤50 dark red, 51–99 light gold, 100 dark gold.
// KEEP: Export name SegmentedRingProgress — subject-card already imports it.
// EDIT: Color thresholds / stroke weight here only.
// RISK: Low

/**
 * SegmentedRingProgress — continuous circular week progress (dashboard SubjectCard).
 */

import * as React from "react";

import { cn } from "@/lib/utils";

export interface SegmentedRingProgressProps {
  /** 0–100 progress. */
  value: number;
  /** Kept for callers; unused (continuous ring). */
  segments?: number;
  /** Outer size in px. */
  size?: number;
  className?: string;
  /** Center caption under the percent. */
  label?: string;
}

function clampPercent(value: number) {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

/** ≤50 dark red · 51–99 light gold · 100 dark gold */
function progressStroke(percent: number) {
  if (percent >= 100) return "#a67c00";
  if (percent >= 51) return "#e8d056";
  return "#991b1b";
}

/** Continuous circular progress — percent (+ optional label) in the center. */
export function SegmentedRingProgress({
  value,
  size = 120,
  className,
  label,
}: SegmentedRingProgressProps) {
  const percent = clampPercent(value);
  const stroke = Math.max(10, Math.round(size * 0.12));
  const r = (size - stroke) / 2;
  const cx = size / 2;
  const cy = size / 2;
  const circumference = 2 * Math.PI * r;
  const dashOffset = circumference * (1 - percent / 100);
  const strokeColor = progressStroke(percent);

  return (
    <div
      data-slot="gs-segmented-ring"
      className={cn(
        "relative inline-flex items-center justify-center",
        className,
      )}
      style={{ width: size, height: size }}
      role="img"
      aria-label={`${percent}%${label ? ` ${label}` : ""}`}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="drop-shadow-[0_4px_12px_rgba(0,0,0,0.35)]"
        aria-hidden
      >
        {/* Recessed track */}
        <circle
          cx={cx}
          cy={cy}
          r={r}
          fill="none"
          stroke="color-mix(in srgb, var(--text-primary) 12%, transparent)"
          strokeWidth={stroke}
        />
        {/* Progress arc */}
        <circle
          cx={cx}
          cy={cy}
          r={r}
          fill="none"
          stroke={strokeColor}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          transform={`rotate(-90 ${cx} ${cy})`}
          className="transition-[stroke-dashoffset,stroke] duration-300 ease-out"
          style={{
            filter: `drop-shadow(0 0 4px color-mix(in srgb, ${strokeColor} 45%, transparent))`,
          }}
        />
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[18px] font-semibold leading-none tracking-tight text-text-primary tabular-nums antialiased">
          {percent}%
        </span>
        {label ? (
          <span className="mt-0.5 text-[10px] font-medium lowercase leading-none tracking-tight text-text-muted antialiased">
            {label}
          </span>
        ) : null}
      </div>
    </div>
  );
}
