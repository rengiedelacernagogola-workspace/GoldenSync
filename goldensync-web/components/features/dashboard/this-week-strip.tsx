"use client";

// WHAT: Dashboard glance strip — plan week, next class, semester GWA.
// SCREEN: Above subject grid on /dashboard when semester has subjects.
// HOW: Presentational; parents pass summaries from this-week-strip + semester-gwa.
// KEEP: GWA uses local Grade Calculator scores — not server grade-engine.
// RISK: Low.

/**
 * Dashboard “This week” strip — three glance cells.
 */

import { BookOpen, CalendarClock, GraduationCap } from "lucide-react";
import * as React from "react";

import { Card } from "@/components/core";
import type { SemesterGwaSummary } from "@/lib/domain/semester-gwa";
import type {
  ThisWeekClassSummary,
  ThisWeekPlanSummary,
} from "@/lib/domain/this-week-strip";
import { cn } from "@/lib/utils";

export type ThisWeekStripProps = {
  plan: ThisWeekPlanSummary;
  nextClass: ThisWeekClassSummary;
  /** Active semester display name for the GWA cell label. */
  semesterLabel: string;
  gwa: SemesterGwaSummary;
  onOpenPlan?: () => void;
  onOpenSchedule?: () => void;
  onOpenCalculator?: () => void;
  className?: string;
};

function Cell({
  icon,
  label,
  headline,
  headlineClassName,
  detail,
  footer,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  headline: string;
  headlineClassName?: string;
  detail: string | null;
  footer?: string | null;
  onClick?: () => void;
}) {
  const interactive = Boolean(onClick);
  // WHAT: One glance cell (label, main value, optional detail/footer). HOW: Sentence-case 14px labels (no all-caps) and tabular numbers for clean reading. RISK: Low
  const body = (
    <>
      <div className="flex items-center gap-space-2 text-sm font-medium text-text-muted">
        <span className="text-text-secondary" aria-hidden>
          {icon}
        </span>
        <span className="min-w-0 truncate">{label}</span>
      </div>
      <p
        className={cn(
          "text-body-sm font-semibold tabular-nums text-text-primary",
          headlineClassName,
        )}
      >
        {headline}
      </p>
      {detail ? (
        <p className="text-sm text-text-secondary line-clamp-2">{detail}</p>
      ) : null}
      {footer ? (
        <p className="text-sm text-text-muted">{footer}</p>
      ) : null}
    </>
  );

  if (interactive) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={cn(
          "flex min-w-0 flex-1 flex-col items-start gap-space-1 rounded-md p-space-3 text-left sm:p-space-2",
          "min-h-11 outline-none transition-colors hover:bg-bg-muted/40",
          "focus-visible:ring-2 focus-visible:ring-border-focus",
        )}
      >
        {body}
      </button>
    );
  }

  return (
    <div className="flex min-w-0 flex-1 flex-col items-start gap-space-1 p-space-2">
      {body}
    </div>
  );
}

/** Three-cell glance strip for the active semester. */
export function ThisWeekStrip({
  plan,
  nextClass,
  semesterLabel,
  gwa,
  onOpenPlan,
  onOpenSchedule,
  onOpenCalculator,
  className,
}: ThisWeekStripProps) {
  /*
   * WHAT: Semester GWA cell — unit-weighted from all subject estimates.
   * HOW: Green when passing (≤ 3.0), red when failing; muted when no scores.
   * SCREEN: Overline = semester name; headline = GWA value.
   * EDIT: Pass threshold in semester-gwa.ts (SEMESTER_GWA_PASS_MAX).
   * RISK: Low
   */
  const gwaHeadline =
    gwa.gwa != null ? `GWA ${gwa.gwaLabel}` : "GWA —";
  const gwaHeadlineClass =
    gwa.passing === true
      ? "text-status-success"
      : gwa.passing === false
        ? "text-status-error"
        : "text-text-muted";
  const gwaDetail =
    gwa.gwa != null
      ? `${gwa.subjectsWithGrades}/${gwa.subjectsTotal} subjects · unit-weighted`
      : gwa.subjectsTotal > 0
        ? "Enter scores in Grade Calculator"
        : "Add subjects to estimate GWA";

  return (
    <Card
      hasHeader
      title="This week"
      className={cn("w-full min-w-0", className)}
      data-slot="gs-this-week-strip"
    >
      <div className="flex w-full min-w-0 flex-col gap-space-2 divide-y divide-border-subtle sm:flex-row sm:gap-space-1 sm:divide-x sm:divide-y-0 sm:divide-border-subtle">
        <Cell
          icon={<BookOpen className="size-3.5" />}
          label="Study week"
          headline={plan.headline}
          detail={plan.detail}
          onClick={onOpenPlan}
        />
        <Cell
          icon={<CalendarClock className="size-3.5" />}
          label="Next class"
          headline={nextClass.headline}
          detail={nextClass.detail}
          onClick={onOpenSchedule}
        />
        <Cell
          icon={<GraduationCap className="size-3.5" />}
          label={semesterLabel.trim() || "Semester"}
          headline={gwaHeadline}
          headlineClassName={gwaHeadlineClass}
          detail={gwaDetail}
          footer="Local Grade Calculator scores"
          onClick={onOpenCalculator}
        />
      </div>
    </Card>
  );
}
