"use client";

// WHAT: Dashboard glance strip — plan week, next class, semester GWA.
// SCREEN: Above subject grid on /dashboard when semester has subjects.
// HOW: Presentational; parents pass summaries from this-week-strip + semester-gwa.
// KEEP: GWA uses local Grade Calculator scores — not server grade-engine.
// RISK: Low.

/**
 * Dashboard “This week” strip — three glance cells (glass floating tiles).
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

/* WHAT: Field titles — 10px / text-ui-sm hard red. RISK: Low */
const CELL_LABEL =
  "text-[10px] font-bold uppercase tracking-wide text-[#dc2626] sm:text-ui-sm";

/** Renders plan headline with “Week N” bigger + hard red. */
function PlanHeadline({ text }: { text: string }) {
  const match = text.match(/^(.*?)(Week\s+)(\d+|—)(.*)$/i);
  if (!match) {
    return (
      <p className="text-body-sm font-semibold tabular-nums text-text-primary">
        {text}
      </p>
    );
  }
  const [, before, weekWord, weekNum, after] = match;
  return (
    <p className="text-body-sm font-semibold tabular-nums text-text-primary">
      {before}
      <span className="text-sm font-bold text-[#dc2626] sm:text-base">
        {weekWord}
        {weekNum}
      </span>
      {after}
    </p>
  );
}

function Cell({
  icon,
  label,
  headline,
  headlineClassName,
  detail,
  footer,
  onClick,
  highlightWeek,
}: {
  icon: React.ReactNode;
  label: string;
  headline: string;
  headlineClassName?: string;
  detail: string | null;
  footer?: string | null;
  onClick?: () => void;
  /** When true, style “Week N” inside the headline as bigger hard red. */
  highlightWeek?: boolean;
}) {
  const interactive = Boolean(onClick);
  const body = (
    <>
      <div className="flex items-center gap-space-2">
        <span className="text-[#dc2626]" aria-hidden>
          {icon}
        </span>
        <span className={cn("min-w-0 truncate", CELL_LABEL)}>{label}</span>
      </div>
      {highlightWeek ? (
        <PlanHeadline text={headline} />
      ) : (
        <p
          className={cn(
            "text-body-sm font-semibold tabular-nums text-text-primary",
            headlineClassName,
          )}
        >
          {headline}
        </p>
      )}
      {detail ? (
        <p className="line-clamp-2 text-sm text-text-secondary">{detail}</p>
      ) : null}
      {footer ? <p className="text-sm text-text-muted">{footer}</p> : null}
    </>
  );

  /* WHAT: Floating glass tile inside the strip (float-in-float). RISK: Low */
  const tileClass = cn(
    "gs-float-btn flex min-w-0 flex-1 flex-col items-start gap-space-1 rounded-[16px]",
    "border border-white/22 bg-[#2e3136]/85 p-space-3 text-left sm:p-space-3",
    "min-h-11 outline-none",
  );

  if (interactive) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={cn(
          tileClass,
          "transition-[background-color,border-color,transform] hover:border-white/40 hover:bg-[#1a1c1f]",
          "focus-visible:ring-2 focus-visible:ring-border-focus",
        )}
      >
        {body}
      </button>
    );
  }

  return <div className={tileClass}>{body}</div>;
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
      floating
      title="This week"
      className={cn("w-full min-w-0", className)}
      data-slot="gs-this-week-strip"
    >
      <div className="flex w-full min-w-0 flex-col gap-space-2 sm:flex-row sm:gap-space-3">
        <Cell
          icon={<BookOpen className="size-3.5" />}
          label="Study week"
          headline={plan.headline}
          detail={plan.detail}
          onClick={onOpenPlan}
          highlightWeek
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
