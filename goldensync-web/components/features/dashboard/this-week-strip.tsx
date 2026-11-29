"use client";

// WHAT: Dashboard glance strip — plan week, next class, grade estimate.
// SCREEN: Above subject grid on /dashboard when semester has subjects.
// HOW: Presentational; parents pass summaries from this-week-strip + estimate helpers.
// KEEP: Label grades as Grade Calculator / local scores — not server grade-engine.
// RISK: Low.

/**
 * Dashboard “This week” strip — three glance cells.
 */

import { BookOpen, CalendarClock, GraduationCap } from "lucide-react";
import * as React from "react";

import { Card } from "@/components/core";
import type { EstimatedSubjectGrade } from "@/lib/domain/estimated-subject-grade";
import type {
  ThisWeekClassSummary,
  ThisWeekPlanSummary,
} from "@/lib/domain/this-week-strip";
import { cn } from "@/lib/utils";

export type ThisWeekStripProps = {
  plan: ThisWeekPlanSummary;
  nextClass: ThisWeekClassSummary;
  grade: EstimatedSubjectGrade | null;
  onOpenPlan?: () => void;
  onOpenSchedule?: () => void;
  onOpenCalculator?: () => void;
  className?: string;
};

function Cell({
  icon,
  label,
  headline,
  detail,
  footer,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  headline: string;
  detail: string | null;
  footer?: string | null;
  onClick?: () => void;
}) {
  const interactive = Boolean(onClick);
  const body = (
    <>
      <div className="flex items-center gap-space-2 text-caption uppercase tracking-wide text-text-muted">
        <span className="text-text-secondary" aria-hidden>
          {icon}
        </span>
        {label}
      </div>
      <p className="text-body-sm font-semibold text-text-primary">{headline}</p>
      {detail ? (
        <p className="text-caption text-text-secondary line-clamp-2">{detail}</p>
      ) : null}
      {footer ? (
        <p className="text-caption text-text-muted">{footer}</p>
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
  grade,
  onOpenPlan,
  onOpenSchedule,
  onOpenCalculator,
  className,
}: ThisWeekStripProps) {
  const gradeHeadline = grade
    ? grade.hasScores
      ? grade.percentLabel
      : "No scores yet"
    : "No grading template";
  const gradeDetail = grade?.hasScores
    ? grade.scaleLabel
      ? `Scale ${grade.scaleLabel}`
      : "From Grade Calculator scores"
    : grade
      ? "Enter scores in Grade Calculator"
      : "Add a grading template to estimate";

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
          label="Grade estimate"
          headline={gradeHeadline}
          detail={gradeDetail}
          footer="Local Grade Calculator scores"
          onClick={onOpenCalculator}
        />
      </div>
    </Card>
  );
}
