"use client";

// WHAT: Final grade breakdown, status banner, letter-grade lookup highlight.
// SCREEN: Grade Calculator between CO score cards and CO passing dashboard.
// HOW: Reads CalculatorSnapshot only — no user input.
// EDIT: Banner colors map from snapshot.status.kind — add kinds in domain first.
// KEEP: NUMERICAL_GRADE_BANDS is shared domain constant, not this file.

/**
 * Overall grade summary — breakdown table, status banner, lookup table.
 */

import * as React from "react";

import { Banner, Card } from "@/components/core";
import {
  CALCULATOR_CARD_TITLE,
  CALCULATOR_LOOKUP_CELL,
  CALCULATOR_LOOKUP_HEAD,
  CALCULATOR_LOOKUP_ROW,
  CALCULATOR_LOOKUP_ROW_ACTIVE,
  CALCULATOR_LOOKUP_SCROLL,
  CALCULATOR_LOOKUP_STACK,
  CALCULATOR_SECTION_LABEL,
  CALCULATOR_TABLE_HEAD,
} from "@/components/features/calculator/calculator-chrome";
import {
  formatPct,
  NUMERICAL_GRADE_BANDS,
  type CalculatorSnapshot,
} from "@/lib/domain/co-grade-calculator";
import { cn } from "@/lib/utils";

export type GradeSummaryPanelProps = {
  snapshot: CalculatorSnapshot;
};

/** Section 3 — final grade breakdown + status + lookup. */
export function GradeSummaryPanel({ snapshot }: GradeSummaryPanelProps) {
  const bannerVariant =
    snapshot.status.kind === "PASSED"
      ? "Success"
      : snapshot.status.kind === "FAILED"
        ? "Error"
        : snapshot.status.kind === "CONDITIONAL"
          ? "Warning"
          : "Info";

  // HOW: Highlights lookup row when user entered scores and grade band is known.
  const highlightIndex =
    snapshot.anyScoreEntered && snapshot.grade
      ? snapshot.grade.bandIndex
      : -1;

  return (
    <Card
      title="Overall Grade Summary"
      hasHeader
      floating={false}
      className={cn(
        "gs-glass-float-force w-full min-w-0",
        CALCULATOR_CARD_TITLE,
      )}
    >
      <div className="flex w-full min-w-0 flex-col gap-space-6">
        <div className="w-full min-w-0 overflow-x-auto">
          <table className="w-full min-w-[420px] table-fixed border-collapse text-left">
            <thead>
              <tr className="border-b border-border-subtle bg-white/10">
                  {(
                    [
                      "Course Outcome",
                      "CO Average",
                      "CO Weight",
                      "Weighted Contribution",
                    ] as const
                  ).map((h) => (
                  <th
                    key={h}
                    className={cn("px-space-2 py-space-2", CALCULATOR_TABLE_HEAD)}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {snapshot.cos.map((co) => (
                <tr
                  key={co.groupId}
                  className="border-b border-border-subtle"
                >
                  <td className="px-space-2 py-space-2 text-[11px] font-medium text-text-primary">
                    {co.code}
                  </td>
                  <td className="px-space-2 py-space-2 text-[11px] tabular-nums text-text-secondary">
                    {formatPct(co.average)}%
                  </td>
                  <td className="px-space-2 py-space-2 text-[11px] tabular-nums text-text-secondary">
                    {formatPct(co.coWeightPercent, 0)}%
                  </td>
                  <td className="px-space-2 py-space-2 text-[11px] tabular-nums text-text-primary">
                    {formatPct(co.contribution)}%
                  </td>
                </tr>
              ))}
              <tr className="bg-white/10">
                <td className="px-space-2 py-space-2 text-[11px] font-semibold text-text-primary">
                  TOTAL
                </td>
                <td className="px-space-2 py-space-2 text-[11px] text-text-muted">
                  —
                </td>
                <td className="px-space-2 py-space-2 text-[11px] font-semibold tabular-nums text-text-primary">
                  100%
                </td>
                <td className="px-space-2 py-space-2 text-[11px] font-semibold tabular-nums text-text-primary">
                  {formatPct(snapshot.finalAverage)}%
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <Banner
          variant={bannerVariant}
          message={`${snapshot.status.label}. ${snapshot.status.message}`}
          className="w-full"
        />

        {snapshot.grade ? (
          <p className="text-body-sm text-text-secondary">
            Numerical grade:{" "}
            <span className="font-semibold text-text-primary">
              {snapshot.grade.numerical} ({snapshot.grade.letter})
            </span>
            {" — "}
            {snapshot.grade.description}
          </p>
        ) : null}

        <div className="flex w-full min-w-0 flex-col items-center gap-space-3">
          <p className={CALCULATOR_SECTION_LABEL}>Numerical grade lookup</p>
          {/* WHAT: Shared grid columns inside equal-width capsules — tabular, no jagged ends. */}
          <div className={CALCULATOR_LOOKUP_SCROLL}>
            <div
              className={CALCULATOR_LOOKUP_STACK}
              role="table"
              aria-label="Numerical grade lookup"
            >
              <div className={CALCULATOR_LOOKUP_ROW} role="row">
                {(
                  ["Numerical", "% Range", "Letter", "Description"] as const
                ).map((h) => (
                  <div key={h} className={CALCULATOR_LOOKUP_HEAD} role="columnheader">
                    {h}
                  </div>
                ))}
              </div>
              {NUMERICAL_GRADE_BANDS.map((band, i) => {
                const active = i === highlightIndex;
                const numerical = Number.isInteger(band.grade)
                  ? band.grade.toFixed(1)
                  : String(band.grade);
                return (
                  <div
                    key={`${band.grade}-${band.letter}`}
                    role="row"
                    className={cn(
                      CALCULATOR_LOOKUP_ROW,
                      active && CALCULATOR_LOOKUP_ROW_ACTIVE,
                    )}
                  >
                    <div
                      role="cell"
                      className={cn(
                        "font-medium tabular-nums text-text-primary",
                        CALCULATOR_LOOKUP_CELL,
                      )}
                    >
                      {numerical}
                    </div>
                    <div
                      role="cell"
                      className={cn("text-text-secondary", CALCULATOR_LOOKUP_CELL)}
                    >
                      {band.percentLabel}
                    </div>
                    <div
                      role="cell"
                      className={cn(
                        "font-medium text-text-primary",
                        CALCULATOR_LOOKUP_CELL,
                      )}
                    >
                      {band.letter}
                    </div>
                    <div
                      role="cell"
                      className={cn(
                        "min-w-0 whitespace-normal break-words text-text-secondary",
                        "text-[13px] leading-snug sm:text-[15px]",
                      )}
                    >
                      {band.description}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}
