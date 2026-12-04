"use client";

// WHAT: Tappable "Last Absent" summary card + modal showing all classes on that date.
// HOW: Clicking the card calls GET /api/attendance/day?date=... and shows "X / Y Present" + records.
// SCREEN: Left summary box on /attendance; shows "No absences recorded" when student has 0 absences.
// RISK: Low — read-only UI + modal.

import { AlertTriangle, ArrowRight, CheckCircle2 } from "lucide-react";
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
import { fetchAttendanceRecords } from "@/lib/api/attendance";
import type {
  AttendanceRecordsLogDto,
  AttendanceSummaryDto,
} from "@/lib/services/attendance";

function formatShortDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
  return dt.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export interface LastAbsentBoxProps {
  lastAbsent: AttendanceSummaryDto["last_absent"];
  loading?: boolean;
  /** When true, renders without its own outer glass card (for embedding in a combined card). */
  embedded?: boolean;
}

function formatCompactDate(iso: string): string {
  const [y, m, d] = iso.split("-");
  if (!y || !m || !d) return iso;
  return `${m}-${d}-${y.slice(-2)}`;
}

function formatTime12h(time: string): string {
  const match = /^(\d{1,2}):(\d{2})$/.exec(time.trim());
  if (!match) return time;
  const rawHour = Number(match[1]);
  const minute = match[2];
  if (Number.isNaN(rawHour) || rawHour < 0 || rawHour > 23) return time;
  const period = rawHour >= 12 ? "PM" : "AM";
  const hour12 = rawHour % 12 === 0 ? 12 : rawHour % 12;
  return `${hour12}:${minute} ${period}`;
}

function formatMonthLabel(ym: string): string {
  const [y, m] = ym.split("-").map(Number);
  if (!y || !m) return ym;
  const dt = new Date(Date.UTC(y, m - 1, 1));
  return dt.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

function subjectCodeOnly(label: string): string {
  return label.split(/\s+[–—-]\s+/)[0]?.trim() || label;
}

export function LastAbsentBox({
  lastAbsent,
  loading = false,
  embedded = false,
}: LastAbsentBoxProps) {
  const [open, setOpen] = React.useState(false);
  const [logsLoading, setLogsLoading] = React.useState(false);
  const [logsData, setLogsData] =
    React.useState<AttendanceRecordsLogDto | null>(null);
  const [logsError, setLogsError] = React.useState<string | null>(null);
  const [selectedSubjectCode, setSelectedSubjectCode] =
    React.useState<string>("all");
  const [selectedMonth, setSelectedMonth] = React.useState<string>("all");

  async function handleOpen() {
    if (!lastAbsent) return;
    setOpen(true);
    setLogsLoading(true);
    setLogsError(null);
    try {
      const data = await fetchAttendanceRecords();
      setLogsData(data);
    } catch (err) {
      setLogsError(
        err instanceof Error ? err.message : "Could not load attendance logs.",
      );
    } finally {
      setLogsLoading(false);
    }
  }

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
    <>
      <button
        type="button"
        disabled={!lastAbsent}
        onClick={() => void handleOpen()}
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
            Absent Logs
          </span>
          {lastAbsent ? (
            <AlertTriangle
              className={embedded ? "size-3 shrink-0 text-status-warning" : "size-4 text-status-warning"}
              aria-hidden
            />
          ) : (
            <CheckCircle2
              className={embedded ? "size-3 shrink-0 text-status-success" : "size-4 text-status-success"}
              aria-hidden
            />
          )}
        </div>

        {!lastAbsent ? (
          <div className="flex min-w-0 flex-col gap-0.5">
            <p
              className={
                embedded
                  ? "line-clamp-1 text-xs font-bold text-text-primary"
                  : "text-heading-sm text-text-primary"
              }
            >
              {embedded ? "No absences" : "No absences recorded"}
            </p>
            <p
              className={
                embedded
                  ? "line-clamp-2 text-[10px] leading-tight text-text-muted"
                  : "text-body-sm text-text-muted"
              }
            >
              {embedded ? "None logged yet." : "No missed classes logged yet."}
            </p>
          </div>
        ) : (
          <div className="flex w-full min-w-0 flex-col items-center gap-0.5">
            <p
              className={
                embedded
                  ? "w-full truncate font-mono text-xs font-bold text-text-primary"
                  : "text-heading-sm tabular-nums text-text-primary"
              }
              title={lastAbsent.subject}
            >
              {embedded
                ? subjectCodeOnly(lastAbsent.subject)
                : formatShortDate(lastAbsent.date)}
            </p>
            <p
              className={
                embedded
                  ? "truncate text-[10px] tabular-nums text-text-secondary"
                  : "text-body-sm text-text-secondary"
              }
            >
              {embedded
                ? formatCompactDate(lastAbsent.date)
                : lastAbsent.subject}
            </p>
            {lastAbsent.time && !embedded ? (
              <p className="text-caption tabular-nums text-text-muted">
                {lastAbsent.time}
              </p>
            ) : null}
          </div>
        )}

        {lastAbsent ? (
          <div
            className={
              embedded
                ? "flex w-full items-center justify-center gap-0.5 text-[10px] font-semibold text-brand-gold"
                : "flex items-center justify-end gap-space-1 text-caption font-medium text-brand-gold"
            }
          >
            <span>{embedded ? "View summary" : "View day summary"}</span>
            <ArrowRight className={embedded ? "size-2.5" : "size-3.5"} aria-hidden />
          </div>
        ) : null}
      </button>

      {open && typeof document !== "undefined"
        ? createPortal(
            <div
              className="gs-overlay-backdrop fixed inset-0 z-[120] flex items-center justify-center overflow-y-auto p-space-4"
              onClick={(e) => {
                if (e.target === e.currentTarget) setOpen(false);
              }}
            >
              <Modal
                title="Attendance Summary"
                description="Student Record Logs"
                onClose={() => setOpen(false)}
                footer={
                  <Button
                    variant="Secondary"
                    size="md"
                    onClick={() => setOpen(false)}
                  >
                    Close
                  </Button>
                }
              >
        {logsLoading ? (
          <p className="text-body-sm text-text-muted">Loading record logs…</p>
        ) : logsError ? (
          <p className="text-body-sm text-status-error">{logsError}</p>
        ) : logsData ? (
          (() => {
            const subjectCodes = Array.from(
              new Set(logsData.records.map((r) => subjectCodeOnly(r.subject))),
            ).sort((a, b) => a.localeCompare(b));
            const months = Array.from(
              new Set(logsData.records.map((r) => r.date.slice(0, 7))),
            ).sort((a, b) => b.localeCompare(a));

            const filteredRecords = logsData.records.filter((r) => {
              if (
                selectedSubjectCode !== "all" &&
                subjectCodeOnly(r.subject) !== selectedSubjectCode
              ) {
                return false;
              }
              if (
                selectedMonth !== "all" &&
                !r.date.startsWith(selectedMonth)
              ) {
                return false;
              }
              return true;
            });
            const totalPresent = filteredRecords.filter(
              (r) => r.status === "present" || r.status === "late",
            ).length;
            const totalClasses = filteredRecords.length;
            const absentCount = filteredRecords.filter(
              (r) => r.status === "absent",
            ).length;
            const highAbsenceWarning = absentCount >= 2;
            const headerParts: string[] = [];
            if (selectedSubjectCode !== "all") {
              headerParts.push(selectedSubjectCode);
            }
            if (selectedMonth !== "all") {
              headerParts.push(formatMonthLabel(selectedMonth));
            }
            const headerLabel =
              headerParts.length > 0 ? headerParts.join(" · ") : "All Records";

            return (
              <div className="flex flex-col gap-3">
                <div className="grid grid-cols-2 gap-2">
                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor="attendance-logs-subject-filter"
                      className="text-caption font-medium text-text-secondary"
                    >
                      Subject
                    </label>
                    <Select
                      value={selectedSubjectCode}
                      onValueChange={(v) => setSelectedSubjectCode(v ?? "all")}
                    >
                      <SelectTrigger
                        id="attendance-logs-subject-filter"
                        className="h-9 w-full rounded-[12px] border border-[var(--glass-input-border)] bg-[var(--glass-input-bg)] px-space-3 text-body-sm text-text-primary focus-visible:border-accent-primary"
                      >
                        <SelectValue placeholder="All subjects">
                          {selectedSubjectCode === "all"
                            ? "All subjects"
                            : selectedSubjectCode}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent
                        alignItemWithTrigger={false}
                        className="glass-md border border-border-default bg-bg-overlay text-text-primary shadow-xl"
                      >
                        <SelectItem
                          value="all"
                          className="min-h-9 cursor-pointer text-body-sm text-text-primary focus:bg-accent-primary/15 focus:text-text-primary"
                        >
                          All subjects
                        </SelectItem>
                        {subjectCodes.map((code) => (
                          <SelectItem
                            key={code}
                            value={code}
                            className="min-h-9 cursor-pointer text-body-sm text-text-primary focus:bg-accent-primary/15 focus:text-text-primary"
                          >
                            {code}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor="attendance-logs-month-filter"
                      className="text-caption font-medium text-text-secondary"
                    >
                      Month
                    </label>
                    <Select
                      value={selectedMonth}
                      onValueChange={(v) => setSelectedMonth(v ?? "all")}
                    >
                      <SelectTrigger
                        id="attendance-logs-month-filter"
                        className="h-9 w-full rounded-[12px] border border-[var(--glass-input-border)] bg-[var(--glass-input-bg)] px-space-3 text-body-sm text-text-primary focus-visible:border-accent-primary"
                      >
                        <SelectValue placeholder="All months">
                          {selectedMonth === "all"
                            ? "All months"
                            : formatMonthLabel(selectedMonth)}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent
                        alignItemWithTrigger={false}
                        className="glass-md border border-border-default bg-bg-overlay text-text-primary shadow-xl"
                      >
                        <SelectItem
                          value="all"
                          className="min-h-9 cursor-pointer text-body-sm text-text-primary focus:bg-accent-primary/15 focus:text-text-primary"
                        >
                          All months
                        </SelectItem>
                        {months.map((ym) => (
                          <SelectItem
                            key={ym}
                            value={ym}
                            className="min-h-9 cursor-pointer text-body-sm text-text-primary focus:bg-accent-primary/15 focus:text-text-primary"
                          >
                            {formatMonthLabel(ym)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div
                  className={`gs-float-btn flex flex-wrap items-center justify-between gap-2 rounded-[14px] bg-white/[0.05] px-4 py-2.5 ${
                    highAbsenceWarning
                      ? "!border-[#f87171]/60 bg-[#f87171]/10"
                      : "!border-status-success/45 bg-status-success/10"
                  }`}
                >
                  <div className="flex min-w-0 flex-col justify-center gap-0.5">
                    <span className="text-body-sm font-bold leading-none text-text-primary">
                      {headerLabel}
                    </span>
                    {highAbsenceWarning ? (
                      <span className="inline-flex items-center gap-1 text-caption font-semibold text-status-error">
                        <AlertTriangle className="size-3.5 shrink-0" aria-hidden />
                        Warning: {absentCount} absences logged
                      </span>
                    ) : null}
                  </div>
                  <span
                    className={`rounded-full border px-3 py-1 font-mono text-heading-sm font-bold tabular-nums ${
                      highAbsenceWarning
                        ? "border-[#f87171]/50 bg-[#f87171]/15 text-status-error"
                        : "border-status-success/40 bg-status-success/15 text-status-success"
                    }`}
                  >
                    {totalPresent} / {totalClasses}
                  </span>
                </div>

                {filteredRecords.length > 0 ? (
                  <ul className="flex flex-col gap-space-2">
                    {filteredRecords.map((rec) => (
                      <li
                        key={rec.id}
                        className="flex items-center justify-between gap-space-3 rounded-lg border border-border-subtle px-space-3 py-2 text-body-sm"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium text-text-primary">
                            {rec.subject}
                          </p>
                          <p className="text-caption tabular-nums text-text-muted">
                            {formatShortDate(rec.date)}
                            {rec.time_in
                              ? ` · ${formatTime12h(rec.time_in)}${
                                  rec.time_out
                                    ? ` – ${formatTime12h(rec.time_out)}`
                                    : ""
                                }`
                              : ""}
                          </p>
                        </div>
                        <span
                          className={
                            rec.status === "absent"
                              ? "shrink-0 rounded-full bg-status-error/15 px-2.5 py-0.5 text-caption font-medium text-status-error"
                              : rec.status === "late"
                                ? "shrink-0 rounded-full bg-status-warning/15 px-2.5 py-0.5 text-caption font-medium text-status-warning"
                                : "shrink-0 rounded-full bg-status-success/15 px-2.5 py-0.5 text-caption font-medium text-status-success"
                          }
                        >
                          {rec.status.charAt(0).toUpperCase() + rec.status.slice(1)}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="rounded-xl border border-border-subtle bg-bg-surface/40 px-space-3 py-space-3 text-center text-body-sm text-text-muted">
                    No attendance records match this filter.
                  </p>
                )}
              </div>
            );
          })()
        ) : null}
              </Modal>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
