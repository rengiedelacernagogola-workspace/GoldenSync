"use client";

// WHAT: Card showing the most recent class the student attended.
// HOW: Displays subject name, date, optional time range, and status badge; clicking opens subject detail.
// SCREEN: Right summary box on /attendance; shows empty state if no classes logged yet.
// RISK: Low — read-only display card.

import { CheckCircle2, Clock } from "lucide-react";
import * as React from "react";

import type { AttendanceSummaryDto } from "@/lib/services/attendance";

function formatDisplayDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
  return dt.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export interface LastSubjectAttendedProps {
  lastAttended: AttendanceSummaryDto["last_attended"];
  loading?: boolean;
  onSelectSubject?: (subjectId: string) => void;
  /** When true, renders without its own outer glass card (for embedding in a combined card). */
  embedded?: boolean;
}

function formatCompactDate(iso: string): string {
  const [y, m, d] = iso.split("-");
  if (!y || !m || !d) return iso;
  return `${m}-${d}-${y.slice(-2)}`;
}

function subjectCodeOnly(label: string): string {
  return label.split(/\s+[–—-]\s+/)[0]?.trim() || label;
}

export function LastSubjectAttended({
  lastAttended,
  loading = false,
  onSelectSubject,
  embedded = false,
}: LastSubjectAttendedProps) {
  if (loading) {
    return (
      <div
        aria-busy="true"
        className={
          embedded
            ? "h-16 w-full animate-pulse rounded-[14px] bg-white/5"
            : "gs-glass min-h-56 w-full animate-pulse rounded-[24px] p-space-6"
        }
      />
    );
  }

  return (
    <button
      type="button"
      disabled={!lastAttended || !onSelectSubject}
      onClick={() => {
        if (lastAttended && onSelectSubject) {
          onSelectSubject(lastAttended.subject_id);
        }
      }}
      className={
        embedded
          ? "flex w-full min-w-0 flex-col items-center justify-center gap-1 rounded-[12px] px-1 py-1 text-center transition-colors hover:bg-white/[0.04] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-primary disabled:cursor-default disabled:hover:bg-transparent"
          : "gs-glass flex w-full flex-col items-center justify-between gap-space-4 rounded-[24px] p-space-4 text-center transition-colors hover:border-border-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-primary disabled:cursor-default disabled:hover:border-border-subtle sm:p-space-6"
      }
    >
      <div className="flex w-full items-center justify-center gap-1">
        <span
          className={
            embedded
              ? "truncate text-[11px] font-semibold text-text-muted"
              : "text-body-sm font-medium text-text-muted"
          }
        >
          {embedded ? "Last attended" : "Last subject attended"}
        </span>
        {lastAttended ? (
          <span
            className={
              embedded
                ? "inline-flex shrink-0 items-center gap-0.5 rounded-full bg-status-success/15 px-1.5 py-0.5 text-[10px] font-semibold text-status-success"
                : "inline-flex items-center gap-1 rounded-full bg-status-success/15 px-2.5 py-0.5 text-caption font-medium text-status-success"
            }
          >
            <CheckCircle2 className={embedded ? "size-2.5" : "size-3.5"} aria-hidden />
            {lastAttended.status === "late" ? "Late" : "Present"}
          </span>
        ) : (
          <Clock
            className={embedded ? "size-3 shrink-0 text-text-muted" : "size-4 text-text-muted"}
            aria-hidden
          />
        )}
      </div>

      {!lastAttended ? (
        <div className="flex min-w-0 flex-col gap-0.5">
          <p
            className={
              embedded
                ? "line-clamp-1 text-xs font-bold text-text-primary"
                : "text-heading-sm text-text-primary"
            }
          >
            {embedded ? "None yet" : "No subjects attended yet"}
          </p>
          <p
            className={
              embedded
                ? "line-clamp-2 text-[10px] leading-tight text-text-muted"
                : "text-body-sm text-text-muted"
            }
          >
            {embedded
              ? "Log a class to start."
              : "Log a class session to start tracking your attendance."}
          </p>
        </div>
      ) : (
        <div className="flex w-full min-w-0 flex-col items-center gap-0.5">
          <p
            title={lastAttended.subject}
            className={
              embedded
                ? "w-full truncate font-mono text-xs font-bold text-text-primary"
                : "text-heading-sm text-text-primary"
            }
          >
            {embedded
              ? subjectCodeOnly(lastAttended.subject)
              : lastAttended.subject}
          </p>
          <div
            className={
              embedded
                ? "flex flex-wrap items-baseline justify-center gap-x-1.5 text-[10px] tabular-nums text-text-secondary"
                : "flex flex-wrap items-baseline gap-x-space-3 gap-y-space-1 text-body-sm tabular-nums text-text-secondary"
            }
          >
            <span>
              {embedded
                ? formatCompactDate(lastAttended.date)
                : formatDisplayDate(lastAttended.date)}
            </span>
            {lastAttended.time_range && !embedded ? (
              <span className="text-caption text-text-muted">
                {lastAttended.time_range}
              </span>
            ) : null}
          </div>
          {lastAttended.note && !embedded ? (
            <p className="text-caption text-text-muted">{lastAttended.note}</p>
          ) : null}
        </div>
      )}
    </button>
  );
}
