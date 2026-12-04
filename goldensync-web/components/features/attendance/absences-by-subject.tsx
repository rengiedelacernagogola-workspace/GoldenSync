"use client";

// WHAT: List of all subjects with absence counts, filter dropdown, warning badges, and tap-to-view absence log.
// HOW: Green = 0 absences, Yellow = 1–2, Red = 3+ (at risk). Clicking a row fetches /api/attendance/subject/:id.
// SCREEN: Bottom main section of /attendance.
// EDIT: Adjust badge thresholds in getStatusTone if school policy changes. RISK: Low.

import { AlertTriangle, CheckCircle2, ChevronRight } from "lucide-react";
import * as React from "react";
import { createPortal } from "react-dom";

import { Button, Modal } from "@/components/core";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { fetchSubjectAttendance } from "@/lib/api/attendance";
import { patchSubject } from "@/lib/api/subjects";
import type {
  AttendanceSummaryDto,
  SubjectAttendanceDto,
} from "@/lib/services/attendance";
import { cn } from "@/lib/utils";

function formatAbsenceDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
  return dt.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export interface AbsencesBySubjectProps {
  totalAbsences: number;
  bySubject: AttendanceSummaryDto["by_subject"];
  loading?: boolean;
  /** Optional external trigger to open a specific subject's absence log. */
  selectedSubjectId?: string | null;
  onClearSelectedSubject?: () => void;
  /** Called after the user updates a subject's max allowed absences. */
  onUpdated?: () => void;
}

export function AbsencesBySubject({
  bySubject,
  loading = false,
  selectedSubjectId = null,
  onClearSelectedSubject,
  onUpdated,
}: AbsencesBySubjectProps) {
  const [filterId, setFilterId] = React.useState<string>("");
  const [detailOpen, setDetailOpen] = React.useState(false);
  const [detailLoading, setDetailLoading] = React.useState(false);
  const [detailData, setDetailData] =
    React.useState<SubjectAttendanceDto | null>(null);
  const [detailError, setDetailError] = React.useState<string | null>(null);
  const [maxAllowedInput, setMaxAllowedInput] = React.useState<string>("");
  const [savingMax, setSavingMax] = React.useState(false);
  const [maxError, setMaxError] = React.useState<string | null>(null);
  const [maxSaved, setMaxSaved] = React.useState(false);

  React.useEffect(() => {
    if (
      bySubject.length > 0 &&
      !bySubject.some((s) => s.subject_id === filterId)
    ) {
      setFilterId(bySubject[0].subject_id);
    }
  }, [bySubject, filterId]);

  const openSubjectDetail = React.useCallback(async (subjectId: string) => {
    setDetailOpen(true);
    setDetailLoading(true);
    setDetailError(null);
    setMaxError(null);
    setMaxSaved(false);
    try {
      const data = await fetchSubjectAttendance(subjectId);
      setDetailData(data);
      setMaxAllowedInput(String(data.max_allowed));
    } catch (err) {
      setDetailError(
        err instanceof Error ? err.message : "Could not load subject absences.",
      );
    } finally {
      setDetailLoading(false);
    }
  }, []);

  const handleSaveMaxAllowed = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detailData || savingMax) return;
    const parsed = Number.parseInt(maxAllowedInput.trim(), 10);
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > 30) {
      setMaxError("Enter a whole number between 1 and 30.");
      return;
    }
    setSavingMax(true);
    setMaxError(null);
    setMaxSaved(false);
    try {
      await patchSubject(detailData.subject.id, {
        maxAllowedAbsences: parsed,
      });
      const refreshed = await fetchSubjectAttendance(detailData.subject.id);
      setDetailData(refreshed);
      setMaxAllowedInput(String(refreshed.max_allowed));
      setMaxSaved(true);
      onUpdated?.();
    } catch (err) {
      setMaxError(
        err instanceof Error ? err.message : "Could not save allowed absences.",
      );
    } finally {
      setSavingMax(false);
    }
  };

  React.useEffect(() => {
    if (selectedSubjectId) {
      void openSubjectDetail(selectedSubjectId);
      onClearSelectedSubject?.();
    }
  }, [selectedSubjectId, openSubjectDetail, onClearSelectedSubject]);

  const activeSubject = React.useMemo(
    () => bySubject.find((row) => row.subject_id === filterId) ?? bySubject[0] ?? null,
    [bySubject, filterId],
  );

  const visibleRows = React.useMemo(
    () => (activeSubject ? [activeSubject] : []),
    [activeSubject],
  );

  if (loading) {
    return (
      <div
        aria-busy="true"
        className="gs-glass min-h-56 w-full animate-pulse rounded-[24px] p-space-6"
      />
    );
  }

  return (
    <>
      <section
        aria-label="Total absences by subject"
        className="gs-glass flex min-h-56 w-full flex-col gap-space-4 rounded-[24px] p-space-4 sm:p-space-6"
      >
        <div className="flex flex-col gap-space-3">
          <div className="flex flex-col items-center gap-space-1 text-center">
            <h3 className="text-heading-md text-text-primary">
              Total absences
            </h3>
            {activeSubject ? (
              <p className="text-body-sm text-text-muted">
                {activeSubject.code}:{" "}
                <span
                  className={cn(
                    "font-semibold tabular-nums",
                    activeSubject.absences === 0
                      ? "text-status-success"
                      : activeSubject.at_risk
                        ? "text-status-error"
                        : "text-brand-gold",
                  )}
                >
                  {activeSubject.absences}{" "}
                  {activeSubject.absences === 1 ? "absent" : "absences"}
                </span>
              </p>
            ) : null}
          </div>

          {bySubject.length > 0 ? (
            <div className="flex items-center gap-space-2">
              <label htmlFor="attendance-subject-filter" className="sr-only">
                Select subject
              </label>
              <Select
                value={activeSubject?.subject_id ?? ""}
                onValueChange={(v) => setFilterId(v ?? "")}
              >
                <SelectTrigger
                  id="attendance-subject-filter"
                  className="min-h-11 w-full rounded-xl border border-[var(--glass-input-border)] bg-[var(--glass-input-bg)] px-space-3 text-base text-text-primary focus-visible:border-accent-primary sm:text-ui"
                >
                  <SelectValue placeholder="Select subject">
                    {activeSubject ? activeSubject.code : "Select subject"}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent
                  alignItemWithTrigger={false}
                  className="glass-md border border-border-default bg-bg-overlay text-text-primary shadow-xl"
                >
                  {bySubject.map((s) => (
                    <SelectItem
                      key={s.subject_id}
                      value={s.subject_id}
                      className="min-h-10 cursor-pointer text-body-sm text-text-primary focus:bg-accent-primary/15 focus:text-text-primary"
                    >
                      {s.code}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : null}
        </div>

        {visibleRows.length === 0 ? (
          <p className="text-body-sm text-text-muted">
            No subjects found yet. Add a subject on the Dashboard to track
            absences.
          </p>
        ) : (
          <ul className="flex flex-col divide-y divide-border-subtle">
            {visibleRows.map((row) => {
              const isPerfect = row.absences === 0;
              const isAtRisk = row.at_risk;
              return (
                <li key={row.subject_id}>
                  <button
                    type="button"
                    onClick={() => void openSubjectDetail(row.subject_id)}
                    className={cn(
                      "flex min-h-12 w-full items-center justify-between gap-space-3 py-space-3 text-left transition-colors hover:bg-bg-surface/40 focus-visible:outline-2 focus-visible:outline-accent-primary",
                      isAtRisk && "text-status-error",
                    )}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-body-sm font-medium text-text-primary">
                        <span className="font-semibold text-brand-gold">
                          {row.code}
                        </span>{" "}
                        {row.name}
                      </p>
                      <p className="text-caption text-text-muted">
                        {row.absences} of {row.max_allowed} allowed absences
                        used
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-space-2">
                      {isPerfect ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-status-success/15 px-2.5 py-0.5 text-caption font-medium text-status-success">
                          <CheckCircle2 className="size-3.5" aria-hidden />0
                        </span>
                      ) : isAtRisk ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-status-error/15 px-2.5 py-0.5 text-caption font-medium text-status-error">
                          <AlertTriangle className="size-3.5" aria-hidden />
                          {row.absences} At Risk
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-status-warning/15 px-2.5 py-0.5 text-caption font-medium text-status-warning">
                          <AlertTriangle className="size-3.5" aria-hidden />
                          {row.absences}
                        </span>
                      )}
                      <ChevronRight
                        className="size-4 text-text-muted"
                        aria-hidden
                      />
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {detailOpen && typeof document !== "undefined"
        ? createPortal(
            <div
              className="gs-overlay-backdrop fixed inset-0 z-[120] flex items-center justify-center overflow-y-auto p-space-4"
              onClick={(e) => {
                if (e.target === e.currentTarget) setDetailOpen(false);
              }}
            >
              <Modal
                title={
                  detailData
                    ? `${detailData.subject.code} – ${detailData.subject.name}`
                    : "Subject Absence Log"
                }
                description="Recorded absences for this subject."
                onClose={() => setDetailOpen(false)}
                footer={
                  <Button
                    variant="Secondary"
                    size="md"
                    onClick={() => setDetailOpen(false)}
                  >
                    Back
                  </Button>
                }
              >
        {detailLoading ? (
          <p className="text-body-sm text-text-muted">Loading absence log…</p>
        ) : detailError ? (
          <p className="text-body-sm text-status-error">{detailError}</p>
        ) : detailData ? (
          <div className="flex flex-col gap-space-4">
            <div className="flex flex-col gap-space-3 rounded-[14px] border border-border-subtle bg-bg-surface/40 px-space-3 py-space-3">
              <p className="text-body-sm text-text-secondary">
                <span className="font-semibold text-brand-gold">
                  {detailData.total_absent} of {detailData.max_allowed}
                </span>{" "}
                allowed absences used
                {detailData.total_absent >= detailData.max_allowed
                  ? " — At Risk"
                  : ""}
              </p>

              <form
                onSubmit={handleSaveMaxAllowed}
                className="flex flex-col gap-1.5"
              >
                <div className="flex items-center justify-between gap-space-2">
                  <label
                    htmlFor="subject-max-absences-input"
                    className="text-caption font-medium text-text-secondary"
                  >
                    Max absences allowed
                  </label>
                  <div className="flex items-center gap-space-2">
                    <input
                      id="subject-max-absences-input"
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={30}
                      step={1}
                      value={maxAllowedInput}
                      onChange={(e) => {
                        setMaxAllowedInput(e.target.value);
                        setMaxError(null);
                        setMaxSaved(false);
                      }}
                      className="h-9 w-20 rounded-[12px] border border-[var(--glass-input-border)] bg-[var(--glass-input-bg)] px-space-2.5 text-center text-body-sm font-semibold text-text-primary tabular-nums focus:border-accent-primary focus:outline-none"
                    />
                    <Button
                      type="submit"
                      variant="Primary"
                      size="sm"
                      disabled={
                        savingMax ||
                        maxAllowedInput.trim() === "" ||
                        Number.parseInt(maxAllowedInput.trim(), 10) ===
                          detailData.max_allowed
                      }
                    >
                      {savingMax ? "Saving…" : "Save"}
                    </Button>
                  </div>
                </div>
                {maxError ? (
                  <p className="text-caption text-status-error" role="alert">
                    {maxError}
                  </p>
                ) : maxSaved ? (
                  <p className="text-caption text-status-success">
                    Allowed absences updated.
                  </p>
                ) : null}
              </form>
            </div>

            {detailData.absences.length === 0 ? (
              <p className="rounded-xl border border-border-subtle bg-bg-surface/50 px-space-4 py-space-4 text-body-sm text-status-success">
                No absences recorded for this subject.
              </p>
            ) : (
              <ul className="flex flex-col gap-space-2">
                {detailData.absences.map((a) => (
                  <li
                    key={a.id}
                    className="flex flex-col gap-space-1 rounded-lg border border-border-subtle px-space-3 py-space-2.5 text-body-sm"
                  >
                    <div className="flex items-center justify-between gap-space-2">
                      <span className="font-medium text-text-primary">
                        {formatAbsenceDate(a.date)}
                      </span>
                      {a.time ? (
                        <span className="text-caption text-text-muted">
                          {a.time}
                        </span>
                      ) : null}
                    </div>
                    {a.note ? (
                      <p className="text-caption text-text-muted">{a.note}</p>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : null}
              </Modal>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
