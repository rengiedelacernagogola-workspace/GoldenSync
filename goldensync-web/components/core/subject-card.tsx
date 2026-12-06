"use client";

// WHAT: One clickable tile on the dashboard — flip card with key info on the front and details on the back.
// SCREEN: Used only on Dashboard grid (parent passes data only).
// HOW: Same-place double-click/tap toggles flip open/closed; Enter/Space also flips; ripples on every press.
// EDIT: Layout here; flip styles live in globals.css under .gs-flip-*; Overview is opened from the sidebar.
//
// Uiverse flip card adapted from "tricky-robin-67" by ElSombrero2 (Rakotondrasoa Nirilala).
// MIT License, Copyright (c) ElSombrero2 (Rakotondrasoa Nirilala).
// Source: https://uiverse.io/ElSombrero2/tricky-robin-67

/**
 * SubjectCard — Dashboard subject tile (Figma `32:223` + Body `32:40`, UI-040).
 * FLOW: Same-place double-click toggles flip open/closed. Eye/Edit + Ongoing link stopPropagation.
 * Front: name, semester, progress, instructor, ongoing task → Checklist Plan, estimated grade.
 * Back: code, units, prerequisite, dates, college, consultation, outcomes, hours.
 */

import { Eye, Pencil } from "lucide-react";
import * as React from "react";

import { Badge } from "@/components/core/badge";
import { Button } from "@/components/core/button";
import { SegmentedRingProgress } from "@/components/core/segmented-ring-progress";
import { cn } from "@/lib/utils";

export interface SubjectCardProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "title" | "onClick"> {
  code?: string;
  title?: string;
  semester?: string;
  units?: number;
  weeksDone?: number;
  weeksTotal?: number;
  /** Active subject on Dashboard (max one). */
  active?: boolean;
  prerequisite?: string;
  /** "MAJOR" | "MINOR" | null (not set). Shown as Major Subject / Minor Subject. */
  fieldOfStudy?: string | null;
  semesterStartLabel?: string;
  semesterEndLabel?: string;
  latestTask?: string;
  instructorLabel?: string;
  college?: string;
  consultation?: string;
  courseOutcomeCount?: number;
  contactHoursTotal?: number | null;
  contactHoursRemaining?: number | null;
  /** From Grade Calculator scores (local) + grading template. */
  estimatedGradePercent?: number | null;
  estimatedGradeLabel?: string | null;
  estimatedGradeScale?: string | null;
  estimatedGradeHasScores?: boolean;
  onEdit?: () => void;
  /** Opens Checklist Plan topics for this subject (Ongoing value). */
  onOngoingClick?: () => void;
}

/** Percent for ring fill (weeksDone / weeksTotal). */
function progressValue(weeksDone: number, weeksTotal: number): number {
  if (weeksTotal <= 0) return 0;
  return Math.round((weeksDone / weeksTotal) * 100);
}

/* WHAT: Info titles — 10px / text-ui-sm hard red. Values — solid brand gold, no glow. RISK: Low */
const INFO_LABEL =
  "text-[10px] font-bold uppercase tracking-wide text-[#dc2626] sm:text-ui-sm";
const INFO_VALUE =
  "font-bold text-brand-gold [text-shadow:none] [filter:none]";

/**
 * WHAT: Label + value cells for a shared 2-col grid parent (aligned columns, no overflow).
 * HOW: Parent uses `grid-cols-[auto_minmax(0,1fr)]`; longest label sets width for all rows.
 * KEEP: Fragments only — wrapping each row in its own grid re-caps labels and causes overlap.
 */
function DetailRow({
  label,
  value,
  onValueClick,
}: {
  label: string;
  value: string;
  /** When set, value is a button (e.g. Ongoing → Checklist Plan). */
  onValueClick?: () => void;
}) {
  return (
    <>
      <span className={cn(INFO_LABEL, "leading-snug whitespace-nowrap")}>
        {label}
      </span>
      {onValueClick ? (
        <button
          type="button"
          title={value}
          className={cn(
            "min-w-0 truncate text-left text-ui leading-snug",
            INFO_VALUE,
            "underline-offset-2 hover:underline",
            "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-focus",
            "rounded-sm",
          )}
          onClick={(e) => {
            e.stopPropagation();
            onValueClick();
          }}
          onPointerDown={(e) => e.stopPropagation()}
          onKeyDown={(e) => e.stopPropagation()}
        >
          {value}
        </button>
      ) : (
        <span className={cn("min-w-0 truncate text-ui leading-snug", INFO_VALUE)}>
          {value}
        </span>
      )}
    </>
  );
}

/** Shared front/back meta grid — auto label col + truncated value col. */
const DETAIL_GRID =
  "grid w-full min-w-0 grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-3 gap-y-1.5 text-left";

/**
 * Subject card — Uiverse flip layout (front = key info, back = details + Eye/Edit).
 */
export const SubjectCard = React.forwardRef<HTMLDivElement, SubjectCardProps>(
  function SubjectCard(
    {
      className,
      code = "ITE 14",
      title = "Integrative Programming",
      semester = "1st Semester AY 2026–2027",
      units = 3,
      weeksDone = 11,
      weeksTotal = 18,
      active = false,
      prerequisite,
      fieldOfStudy = null,
      semesterStartLabel,
      semesterEndLabel,
      latestTask,
      instructorLabel,
      college,
      consultation,
      courseOutcomeCount,
      contactHoursTotal,
      contactHoursRemaining,
      estimatedGradePercent = null,
      estimatedGradeLabel = null,
      estimatedGradeScale = null,
      estimatedGradeHasScores = false,
      onEdit,
      onOngoingClick,
      ...props
    },
    ref,
  ) {
    const value = progressValue(weeksDone, weeksTotal);
    const total = Math.max(1, weeksTotal);
    const hoursLabel =
      contactHoursTotal == null
        ? "—"
        : contactHoursRemaining == null
          ? `${contactHoursTotal} hrs`
          : contactHoursRemaining <= 0
            ? `0 / ${contactHoursTotal} hrs — semester ended`
            : `${contactHoursRemaining} / ${contactHoursTotal} hrs left`;

    // WHAT: Eye button expands to Pencil (Edit) without triggering card click.
    // HOW: stopPropagation on action buttons; Escape / outside click collapses.
    // RISK: Low — missing stopPropagation would navigate when editing.
    const [editRevealed, setEditRevealed] = React.useState(false);
    const actionsRef = React.useRef<HTMLDivElement>(null);
    const eyeRef = React.useRef<HTMLButtonElement>(null);
    const editRef = React.useRef<HTMLButtonElement>(null);

    function collapseEditReveal(opts?: { restoreEye?: boolean }) {
      setEditRevealed(false);
      if (opts?.restoreEye) {
        window.setTimeout(() => eyeRef.current?.focus(), 0);
      }
    }

    React.useEffect(() => {
      if (!editRevealed) return;

      function onPointerDown(e: PointerEvent) {
        const el = actionsRef.current;
        if (!el) return;
        if (e.target instanceof Node && el.contains(e.target)) return;
        /* Outside click: do not steal focus from the clicked control. */
        collapseEditReveal();
      }

      function onKeyDown(e: KeyboardEvent) {
        if (e.key === "Escape") collapseEditReveal({ restoreEye: true });
      }

      document.addEventListener("pointerdown", onPointerDown);
      document.addEventListener("keydown", onKeyDown);
      return () => {
        document.removeEventListener("pointerdown", onPointerDown);
        document.removeEventListener("keydown", onKeyDown);
      };
    }, [editRevealed]);

    React.useEffect(() => {
      if (!editRevealed) return;
      window.setTimeout(() => editRef.current?.focus(), 0);
    }, [editRevealed]);

    // WHAT: Every mouse, pen or touch press shows gold ripple rings from the press point.
    // HOW: Store the press point as CSS variables, then set data-splash="true" to restart the CSS animation.
    // A timer removes data-splash once the rings have finished. EDIT: Ring timing lives in globals.css under .gs-flip-ring. RISK: Low
    const splashTimerRef = React.useRef<number | null>(null);

    React.useEffect(() => {
      return () => {
        if (splashTimerRef.current != null) window.clearTimeout(splashTimerRef.current);
      };
    }, []);

    // WHAT: Same-place double-click / double-tap toggles flip open and closed on any part of the card.
    // HOW: Second press within 320ms and ~28px of the first toggles data-flipped. Eye/Edit ignored.
    // EDIT: WINDOW_MS / SAME_PX below. RISK: Low
    const [flipped, setFlipped] = React.useState(false);
    const lastTapRef = React.useRef<{ t: number; x: number; y: number } | null>(
      null,
    );
    const DOUBLE_MS = 320;
    const SAME_PX = 28;

    function toggleFlip() {
      setFlipped((v) => !v);
    }

    function isActionsTarget(target: EventTarget | null) {
      return (
        !!actionsRef.current &&
        target instanceof Node &&
        actionsRef.current.contains(target)
      );
    }

    function onRipplePointerDown(e: React.PointerEvent<HTMLDivElement>) {
      if (isActionsTarget(e.target)) return;

      const now = Date.now();
      const prev = lastTapRef.current;
      const near =
        prev != null &&
        now - prev.t < DOUBLE_MS &&
        Math.hypot(e.clientX - prev.x, e.clientY - prev.y) <= SAME_PX;

      if (near) {
        lastTapRef.current = null;
        toggleFlip();
      } else {
        lastTapRef.current = { t: now, x: e.clientX, y: e.clientY };
      }

      const card = e.currentTarget;
      const rect = card.getBoundingClientRect();
      card.style.setProperty("--ripple-x", `${e.clientX - rect.left}px`);
      card.style.setProperty("--ripple-y", `${e.clientY - rect.top}px`);
      card.removeAttribute("data-splash");
      void card.offsetWidth; // force a reflow so the animation restarts on every press
      card.setAttribute("data-splash", "true");
      if (splashTimerRef.current != null) window.clearTimeout(splashTimerRef.current);
      splashTimerRef.current = window.setTimeout(() => {
        card.removeAttribute("data-splash");
        splashTimerRef.current = null;
      }, 960); // rings end at 940ms (last ring: 360ms delay + 580ms)
    }

    return (
      <div
        ref={ref}
        data-slot="gs-subject-card"
        data-active={active ? "true" : undefined}
        role="button"
        tabIndex={0}
        aria-expanded={flipped}
        data-flipped={flipped ? "true" : undefined}
        onPointerDown={onRipplePointerDown}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            toggleFlip();
          }
        }}
        className={cn(
          /* WHAT: Flip card shell. Full height keeps row cards equal; outer shell handles gentle float drift. RISK: Low */
          "gs-flip-card gs-glass-float relative h-full w-full min-w-0 rounded-[24px] outline-none",
          /* WHAT: Double-click should not select text; touch-manipulation removes the double-tap zoom delay. RISK: Low */
          "cursor-pointer select-none touch-manipulation",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-focus",
          className,
        )}
        {...props}
      >
        {/* WHAT: Three rings drawn over both faces on each press. RISK: Low — pointer-events are off. */}
        <span className="gs-flip-ripple" aria-hidden>
          <span className="gs-flip-ring gs-flip-ring--1" />
          <span className="gs-flip-ring gs-flip-ring--2" />
          <span className="gs-flip-ring gs-flip-ring--3" />
        </span>
        <div data-slot="gs-subject-card-body" className="gs-flip-inner">
          {/* WHAT: Front face (resting) — key subject info. RISK: Low */}
          <div
            data-slot="gs-subject-card-front"
            className="gs-flip-face gs-flip-face--front"
          >
            <div className="relative z-10 flex h-full flex-col items-center gap-space-3 p-space-4 text-center sm:p-space-6">
              <p
                className={cn(
                  "line-clamp-2 w-full text-body-sm leading-snug antialiased",
                  INFO_VALUE,
                )}
              >
                {title}
              </p>

              {/* WHAT: Front shows the subject code (swapped with the semester, which moved to the back header). RISK: Low. */}
              <p
                title={code}
                className={cn(
                  "w-full truncate font-mono text-sm antialiased",
                  INFO_VALUE,
                )}
              >
                {code}
              </p>

              <SegmentedRingProgress
                value={value}
                segments={total}
                size={112}
                className="mt-space-1"
              />

              <div
                className={cn(
                  "mt-space-1 border-t border-border-subtle pt-space-3",
                  DETAIL_GRID,
                )}
              >
                <DetailRow
                  label="Instructor"
                  value={(instructorLabel ?? "").trim() || "—"}
                />
                <DetailRow
                  label="Ongoing"
                  value={(latestTask ?? "").trim() || "—"}
                  onValueClick={flipped ? undefined : onOngoingClick}
                />
              </div>

              {/* WHAT: Bottom-aligned grade summary. HOW: mt-auto pins this block to the card bottom; sentence-case 14px label; no width animation. RISK: Low */}
              <div className="mt-auto flex w-full flex-col gap-space-2 border-t border-border-subtle pt-space-3 text-left">
                <p className={INFO_LABEL}>
                  Estimated subject grade
                </p>
                <div className="flex items-end justify-between gap-space-2">
                  <p className={cn("text-heading-sm tabular-nums", INFO_VALUE)}>
                    {estimatedGradeLabel?.trim() ||
                      (estimatedGradeHasScores && estimatedGradePercent != null
                        ? `${estimatedGradePercent.toFixed(2)}%`
                        : "—")}
                  </p>
                  {estimatedGradeHasScores && estimatedGradeScale ? (
                    <p className={cn("text-sm tabular-nums", INFO_VALUE)}>
                      Scale {estimatedGradeScale}
                    </p>
                  ) : (
                    <p className={cn("text-sm", INFO_VALUE)}>No scores yet</p>
                  )}
                </div>
                <div
                  className="h-2 w-full overflow-hidden rounded-full bg-bg-muted"
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={
                    estimatedGradeHasScores && estimatedGradePercent != null
                      ? Math.round(estimatedGradePercent)
                      : 0
                  }
                  aria-label="Estimated subject grade"
                >
                  <div
                    className={cn(
                      "h-full rounded-full transition-colors duration-200 ease-out",
                      estimatedGradeHasScores &&
                        estimatedGradePercent != null &&
                        estimatedGradePercent >= 60
                        ? "bg-brand-gold"
                        : "bg-status-error",
                    )}
                    style={{
                      width: `${
                        estimatedGradeHasScores && estimatedGradePercent != null
                          ? Math.max(0, Math.min(100, estimatedGradePercent))
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* WHAT: Back face — remaining details plus the Eye/Edit buttons. Shown when the card flips. RISK: Low */}
          <div
            data-slot="gs-subject-card-back"
            className="gs-flip-face gs-flip-face--back"
          >
            <div className="gs-flip-blobs" aria-hidden>
              <span className="gs-flip-circle gs-flip-circle--gold" />
              <span className="gs-flip-circle gs-flip-circle--orange" />
              <span className="gs-flip-circle gs-flip-circle--red" />
            </div>
            <div className="gs-flip-back-panel" aria-hidden />

            <div className="relative z-10 flex h-full flex-col items-center gap-4 p-4 text-center sm:p-6">
              {/* WHAT: 3-column card header row (44px spacer · centered code + units stack · 44px Eye/Edit button) so code & units are truly centered. RISK: Low. */}
              <div className="grid w-full grid-cols-[44px_minmax(0,1fr)_44px] items-center gap-2">
                <div aria-hidden />
                <div className="flex min-w-0 flex-col items-center gap-1.5 text-center">
                  {/* WHAT: Back header shows the semester (swapped with the code, which moved to the front). RISK: Low. */}
                  <p
                    title={semester}
                    className={cn(
                      "line-clamp-2 w-full text-ui antialiased",
                      INFO_VALUE,
                    )}
                  >
                    {semester}
                  </p>
                  <Badge
                    label={`${units} units`}
                    size="sm"
                    variant="Default"
                    className="shrink-0"
                  />
                </div>
                {onEdit ? (
                  <div
                    ref={actionsRef}
                    className="relative inline-flex size-11 shrink-0 items-center justify-center justify-self-end"
                    onClick={(e) => e.stopPropagation()}
                    onKeyDown={(e) => e.stopPropagation()}
                  >
                    <Button
                      ref={eyeRef}
                      type="button"
                      variant="IconOnly"
                      size="md"
                      tabIndex={editRevealed ? -1 : 0}
                      aria-hidden={editRevealed}
                      aria-label={`Show edit for ${code}`}
                      title="Show edit"
                      className={cn(
                        "absolute inset-0 text-text-secondary hover:text-text-primary",
                        "transition-opacity duration-150 ease-out",
                        editRevealed
                          ? "pointer-events-none opacity-0"
                          : "opacity-100",
                      )}
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditRevealed(true);
                      }}
                    >
                      <Eye className="size-5" strokeWidth={2} aria-hidden />
                    </Button>
                    <Button
                      ref={editRef}
                      type="button"
                      variant="IconOnly"
                      size="md"
                      tabIndex={editRevealed ? 0 : -1}
                      aria-hidden={!editRevealed}
                      aria-label={`Edit ${code}`}
                      className={cn(
                        "absolute inset-0 text-text-secondary hover:text-text-primary",
                        "transition-opacity duration-150 ease-out",
                        editRevealed
                          ? "opacity-100"
                          : "pointer-events-none opacity-0",
                      )}
                      onClick={(e) => {
                        e.stopPropagation();
                        onEdit();
                        setEditRevealed(false);
                      }}
                    >
                      <Pencil className="size-5" strokeWidth={2} aria-hidden />
                    </Button>
                  </div>
                ) : null}
              </div>

              <div
                className={cn(
                  "mt-space-1 border-t border-border-subtle pt-space-3",
                  DETAIL_GRID,
                )}
              >
                <DetailRow
                  label="Prerequisite"
                  value={(prerequisite ?? "").trim() || "—"}
                />
                <DetailRow
                  label="Field of Study"
                  value={
                    fieldOfStudy === "MAJOR"
                      ? "Major Subject"
                      : fieldOfStudy === "MINOR"
                        ? "Minor Subject"
                        : "—"
                  }
                />
                <DetailRow
                  label="Starts"
                  value={semesterStartLabel?.trim() || "—"}
                />
                <DetailRow
                  label="Ends"
                  value={semesterEndLabel?.trim() || "—"}
                />
                <DetailRow label="College" value={(college ?? "").trim() || "—"} />
                <DetailRow
                  label="Consult"
                  value={(consultation ?? "").trim() || "—"}
                />
                <DetailRow
                  label="Outcomes"
                  value={
                    courseOutcomeCount == null
                      ? "—"
                      : `${courseOutcomeCount} course outcome${courseOutcomeCount === 1 ? "" : "s"}`
                  }
                />
                <DetailRow label="Hours" value={hoursLabel} />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  },
);
