"use client";

// WHAT: Main layout wrapper composing all 4 Attendance sections; Log attendance lives in the records card footer.
// HOW: Fetches /api/attendance/holidays and /api/attendance/summary on mount and refreshes after logging.
// SCREEN: Content area of /attendance (responsive from 320px phone to 2560px+ desktop).
// RISK: Low — coordinates child components and API fetches.

import { Check, Plus, SlidersHorizontal } from "lucide-react";
import * as React from "react";
import { createPortal } from "react-dom";

import { Banner, Button, Menu } from "@/components/core";
import { AbsencesBySubject } from "@/components/features/attendance/absences-by-subject";
import { cn } from "@/lib/utils";
import {
  ContributionGraph,
  type ContributionGraphHandle,
} from "@/components/features/attendance/contribution-graph";
import { EventTrackerCard } from "@/components/features/attendance/event-tracker-card";
import { HolidayBanner } from "@/components/features/attendance/holiday-banner";
import { LastAbsentBox } from "@/components/features/attendance/last-absent-box";
import { LastSubjectAttended } from "@/components/features/attendance/last-subject-attended";
import {
  LogAttendanceModal,
  type LogAttendanceSubjectOption,
} from "@/components/features/attendance/log-attendance-modal";
import {
  fetchAttendanceEvents,
  fetchAttendanceSummary,
  fetchUpcomingHolidays,
} from "@/lib/api/attendance";
import type { UpcomingHolidayDto } from "@/lib/domain/holidays-ph";
import { yearLevelName } from "@/lib/domain/semester-year";
import type { AttendanceSummaryDto } from "@/lib/services/attendance";
import type { AttendanceEventDto } from "@/lib/services/attendance-events";

export interface AttendanceDashboardProps {
  signedIn: boolean;
  subjects: LogAttendanceSubjectOption[];
  /** Active semester label (e.g. "1st Semester"), shown in the heatmap header. */
  semesterLabel?: string | null;
  /** Active semester year level (1–6), shown as the school year in the heatmap header. */
  yearLevel?: number | null;
  onToast: (message: string, variant?: "Success" | "Error") => void;
}

type FloatPos = { top: number; left: number; width: number };

function placeFilterMenu(anchor: HTMLElement): FloatPos {
  const rect = anchor.getBoundingClientRect();
  const width = Math.min(168, Math.max(148, Math.min(rect.width + 48, window.innerWidth - 24)));
  // Prefer under the filter trigger; flip up only if the viewport runs out of room.
  let left = rect.right - width;
  left = Math.max(12, Math.min(left, window.innerWidth - width - 12));
  const below = rect.bottom + 6;
  const spaceBelow = window.innerHeight - below - 12;
  const top =
    spaceBelow >= 160
      ? below
      : Math.max(12, rect.top - 6 - Math.min(280, rect.top - 12));
  return { top, left, width };
}

export function AttendanceDashboard({
  signedIn,
  subjects,
  semesterLabel = null,
  yearLevel = null,
  onToast,
}: AttendanceDashboardProps) {
  const [holidays, setHolidays] = React.useState<UpcomingHolidayDto[]>([]);
  const [summary, setSummary] = React.useState<AttendanceSummaryDto | null>(
    null,
  );
  const [events, setEvents] = React.useState<AttendanceEventDto[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [logOpen, setLogOpen] = React.useState(false);
  const [selectedSubjectId, setSelectedSubjectId] = React.useState<
    string | null
  >(null);
  // WHAT: Subject + Month filter for the combined Last Absent / Last Subject Attended card (floating menu). RISK: Low.
  const [filterOpen, setFilterOpen] = React.useState(false);
  const [filterSubjectId, setFilterSubjectId] = React.useState<string>("all");
  const [filterMonth, setFilterMonth] = React.useState<string>("all");
  const [draftSubjectId, setDraftSubjectId] = React.useState<string>("all");
  const [draftMonth, setDraftMonth] = React.useState<string>("all");
  const [filterPos, setFilterPos] = React.useState<FloatPos | null>(null);
  // WHAT: Ref to ContributionGraph so logging attendance updates today's cell without full re-fetch.
  const graphRef = React.useRef<ContributionGraphHandle | null>(null);
  const logBtnRef = React.useRef<HTMLButtonElement | null>(null);
  const filterBtnRef = React.useRef<HTMLButtonElement | null>(null);
  const filterMenuRef = React.useRef<HTMLDivElement | null>(null);

  const currentYear = React.useMemo(() => new Date().getFullYear(), []);
  const monthOptions = React.useMemo(
    () =>
      [
        "January",
        "February",
        "March",
        "April",
        "May",
        "June",
        "July",
        "August",
        "September",
        "October",
        "November",
        "December",
      ].map((label, idx) => ({
        value: `${currentYear}-${String(idx + 1).padStart(2, "0")}`,
        label,
      })),
    [currentYear],
  );

  const hasActiveFilter = filterSubjectId !== "all" || filterMonth !== "all";

  const activeFilterHint = React.useMemo(() => {
    const parts: string[] = [];
    if (filterSubjectId !== "all") {
      const found = subjects.find((s) => s.id === filterSubjectId);
      if (found) parts.push(found.code);
    }
    if (filterMonth !== "all") {
      const found = monthOptions.find((m) => m.value === filterMonth);
      if (found) parts.push(found.label.slice(0, 3));
    }
    return parts.length > 0 ? parts.join(" · ") : null;
  }, [filterSubjectId, filterMonth, subjects, monthOptions]);

  const loadAll = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [holidayList, summaryData, eventList] = await Promise.all([
        fetchUpcomingHolidays(undefined, 5),
        signedIn
          ? fetchAttendanceSummary({
              subjectId: filterSubjectId === "all" ? undefined : filterSubjectId,
              month: filterMonth === "all" ? undefined : filterMonth,
            })
          : Promise.resolve(null),
        signedIn ? fetchAttendanceEvents() : Promise.resolve([]),
      ]);
      setHolidays(holidayList);
      setSummary(summaryData);
      setEvents(eventList);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not load attendance data.",
      );
    } finally {
      setLoading(false);
    }
  }, [signedIn, filterSubjectId, filterMonth]);

  React.useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const updateFilterPos = React.useCallback(() => {
    if (!filterBtnRef.current) return;
    setFilterPos(placeFilterMenu(filterBtnRef.current));
  }, []);

  React.useEffect(() => {
    if (!filterOpen) return;
    updateFilterPos();
    const onResize = () => updateFilterPos();
    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", onResize, true);
    return () => {
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onResize, true);
    };
  }, [filterOpen, updateFilterPos]);

  React.useEffect(() => {
    if (!filterOpen) return;
    // Use click (not mousedown/touchstart) so Log attendance can receive the same tap.
    function onDocClick(e: MouseEvent) {
      const target = e.target as Node | null;
      if (!target) return;
      if (filterMenuRef.current?.contains(target)) return;
      if (filterBtnRef.current?.contains(target)) return;
      if (logBtnRef.current?.contains(target)) return;
      setFilterOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setFilterOpen(false);
    }
    document.addEventListener("click", onDocClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("click", onDocClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [filterOpen]);

  function openFilter() {
    setDraftSubjectId(filterSubjectId);
    setDraftMonth(filterMonth);
    setLogOpen(false);
    setFilterOpen(true);
  }

  function openLog() {
    if (!signedIn) {
      onToast("Sign in to log attendance.", "Error");
      return;
    }
    if (subjects.length === 0) {
      onToast("Add a subject first, then log attendance.", "Error");
      return;
    }
    setFilterOpen(false);
    setLogOpen(true);
  }

  return (
    <div className="gs-fade-up flex w-full min-w-0 flex-1 flex-col gap-space-6">
      <div className="gs-glass flex flex-col gap-space-1 rounded-[24px] px-space-4 py-space-4 sm:px-space-6 sm:py-space-5">
        <h2 className="text-heading-md text-text-primary">
          Attendance overview
        </h2>
        <p className="text-body-sm text-text-secondary">
          Upcoming holidays, recent classes, and absences by subject.
        </p>
      </div>

      {!signedIn ? (
        <Banner
          variant="Info"
          message="Sign in to log and view your personal attendance records."
          hasAction={false}
          className="w-full"
        />
      ) : null}

      {error ? (
        <Banner
          variant="Error"
          message={error}
          hasAction={false}
          className="w-full"
        />
      ) : null}

      <div className="grid w-full grid-cols-1 items-stretch gap-space-4 md:grid-cols-2 lg:grid-cols-4">
        <HolidayBanner holidays={holidays} loading={loading} />
        {/* WHAT: Combined card — Absent Logs | Last attended; bottom-left Log attendance + Attendance Records filter. RISK: Low. */}
        <div className="gs-glass flex min-h-56 w-full flex-col overflow-hidden rounded-[24px] p-space-3 sm:p-space-4">
          <div className="flex flex-1 flex-col justify-center py-1">
            <div className="grid w-full grid-cols-1 divide-y divide-border-subtle min-[380px]:grid-cols-2 min-[380px]:divide-x min-[380px]:divide-y-0">
              <div className="min-w-0 pb-2 min-[380px]:pb-0 min-[380px]:pr-2">
                <LastAbsentBox
                  lastAbsent={summary?.last_absent ?? null}
                  loading={loading}
                  embedded
                />
              </div>
              <div className="min-w-0 pt-2 min-[380px]:pl-2 min-[380px]:pt-0">
                <LastSubjectAttended
                  lastAttended={summary?.last_attended ?? null}
                  loading={loading}
                  onSelectSubject={(id) => setSelectedSubjectId(id)}
                  embedded
                />
              </div>
            </div>
          </div>
          <div className="h-px w-full shrink-0 bg-border-subtle" aria-hidden />
          <div className="relative z-10 flex items-center justify-start gap-2 pt-3">
            <Button
              ref={logBtnRef}
              type="button"
              variant="Primary"
              size="sm"
              className="relative z-10 min-w-0 flex-1 !px-2.5 !text-[12px] sm:flex-none sm:!px-3 sm:!text-sm"
              onClick={(e) => {
                e.stopPropagation();
                if (logOpen) {
                  setLogOpen(false);
                } else {
                  openLog();
                }
              }}
              aria-expanded={logOpen}
              aria-haspopup="dialog"
            >
              <Plus className="size-3.5 shrink-0" aria-hidden />
              <span className="truncate">Log attendance</span>
            </Button>
            <button
              ref={filterBtnRef}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (filterOpen) {
                  setFilterOpen(false);
                } else {
                  openFilter();
                }
              }}
              className={cn(
                "gs-float-btn relative z-10 inline-flex max-w-[48%] min-w-0 shrink items-center justify-center gap-1 rounded-full bg-white/[0.06] px-2 py-1.5 text-[10px] font-semibold transition-colors sm:max-w-none sm:gap-1.5 sm:px-3 sm:text-[11px]",
                hasActiveFilter || filterOpen
                  ? "!border-brand-gold/55 bg-accent-glass-bg text-brand-gold"
                  : "text-text-secondary hover:text-text-primary",
              )}
              aria-label={
                activeFilterHint
                  ? `Attendance Records, filtered by ${activeFilterHint}`
                  : "Attendance Records"
              }
              aria-expanded={filterOpen}
              aria-haspopup="menu"
              title={
                activeFilterHint
                  ? `Attendance Records · ${activeFilterHint}`
                  : "Attendance Records"
              }
            >
              <SlidersHorizontal className="size-3 shrink-0 sm:size-3.5" aria-hidden />
              <span className="truncate">
                {activeFilterHint
                  ? `Attendance Records · ${activeFilterHint}`
                  : "Attendance Records"}
              </span>
            </button>
          </div>
        </div>
        <EventTrackerCard
          events={events}
          loading={loading}
          signedIn={signedIn}
          onChanged={() => void loadAll()}
          onToast={onToast}
        />
        <AbsencesBySubject
          totalAbsences={summary?.total_absences ?? 0}
          bySubject={summary?.by_subject ?? []}
          loading={loading}
          selectedSubjectId={selectedSubjectId}
          onClearSelectedSubject={() => setSelectedSubjectId(null)}
          onUpdated={() => void loadAll()}
        />
      </div>

      {/* WHAT: GitHub-style 53x7 attendance contribution heatmap below the 4 summary cards. RISK: Low. */}
      <ContributionGraph
        ref={graphRef}
        apiEndpoint="/api/contributions/heatmap"
        enabled={signedIn}
        currentSemesterLabel={semesterLabel}
        schoolYearLabel={yearLevel != null ? yearLevelName(yearLevel) : null}
        footerLinkText="Learn how we count contributions"
      />

      <LogAttendanceModal
        open={logOpen}
        subjects={subjects}
        anchorRef={logBtnRef}
        onClose={() => setLogOpen(false)}
        onSaved={() => {
          onToast("Attendance logged.");
          void loadAll();
          void graphRef.current?.refreshToday();
        }}
        onError={(msg) => onToast(msg, "Error")}
      />

      {filterOpen && filterPos && typeof document !== "undefined"
        ? createPortal(
            <div
              ref={filterMenuRef}
              className="fixed z-[200]"
              style={{
                top: filterPos.top,
                left: filterPos.left,
                width: filterPos.width,
              }}
            >
              <Menu
                variant="filter"
                aria-label="Attendance Records filter"
                className="!max-h-[min(52vh,16rem)] !min-w-0 !w-full !gap-1 !p-1.5"
              >
                <p className="px-1 py-0.5 text-[9px] font-semibold tracking-wide text-white/50 uppercase">
                  Subject
                </p>
                <button
                  type="button"
                  role="menuitemradio"
                  aria-checked={draftSubjectId === "all"}
                  data-selected={draftSubjectId === "all" ? "true" : undefined}
                  className={cn(
                    "gs-choice-row relative flex !min-h-7 w-full items-center justify-center !rounded-md !px-5 !py-1 text-center !text-[10px] leading-none",
                    draftSubjectId === "all"
                      ? "font-semibold text-text-primary"
                      : "text-text-secondary/85",
                  )}
                  onClick={() => {
                    setDraftSubjectId("all");
                    setFilterSubjectId("all");
                  }}
                >
                  All subjects
                  {draftSubjectId === "all" ? (
                    <Check
                      aria-hidden
                      className="pointer-events-none absolute right-1.5 size-3 text-status-success"
                      strokeWidth={3}
                    />
                  ) : null}
                </button>
                {subjects.map((s) => {
                  const active = draftSubjectId === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      role="menuitemradio"
                      aria-checked={active}
                      data-selected={active ? "true" : undefined}
                      className={cn(
                        "gs-choice-row relative flex !min-h-7 w-full items-center justify-center !rounded-md !px-5 !py-1 text-center !text-[10px] leading-none",
                        active
                          ? "font-semibold text-text-primary"
                          : "text-text-secondary/85",
                      )}
                      onClick={() => {
                        setDraftSubjectId(s.id);
                        setFilterSubjectId(s.id);
                      }}
                    >
                      <span className="min-w-0 truncate font-mono tabular-nums">
                        {s.code}
                      </span>
                      {active ? (
                        <Check
                          aria-hidden
                          className="pointer-events-none absolute right-1.5 size-3 text-status-success"
                          strokeWidth={3}
                        />
                      ) : null}
                    </button>
                  );
                })}

                <p className="mt-0.5 border-t border-white/10 px-1 pt-1.5 pb-0.5 text-[9px] font-semibold tracking-wide text-white/50 uppercase">
                  Month
                </p>
                <button
                  type="button"
                  role="menuitemradio"
                  aria-checked={draftMonth === "all"}
                  data-selected={draftMonth === "all" ? "true" : undefined}
                  className={cn(
                    "gs-choice-row relative flex !min-h-7 w-full items-center justify-center !rounded-md !px-5 !py-1 text-center !text-[10px] leading-none",
                    draftMonth === "all"
                      ? "font-semibold text-text-primary"
                      : "text-text-secondary/85",
                  )}
                  onClick={() => {
                    setDraftMonth("all");
                    setFilterMonth("all");
                  }}
                >
                  All months
                  {draftMonth === "all" ? (
                    <Check
                      aria-hidden
                      className="pointer-events-none absolute right-1.5 size-3 text-status-success"
                      strokeWidth={3}
                    />
                  ) : null}
                </button>
                {monthOptions.map((m) => {
                  const active = draftMonth === m.value;
                  return (
                    <button
                      key={m.value}
                      type="button"
                      role="menuitemradio"
                      aria-checked={active}
                      data-selected={active ? "true" : undefined}
                      className={cn(
                        "gs-choice-row relative flex !min-h-7 w-full items-center justify-center !rounded-md !px-5 !py-1 text-center !text-[10px] leading-none",
                        active
                          ? "font-semibold text-text-primary"
                          : "text-text-secondary/85",
                      )}
                      onClick={() => {
                        setDraftMonth(m.value);
                        setFilterMonth(m.value);
                      }}
                    >
                      {m.label.slice(0, 3)}
                      {active ? (
                        <Check
                          aria-hidden
                          className="pointer-events-none absolute right-1.5 size-3 text-status-success"
                          strokeWidth={3}
                        />
                      ) : null}
                    </button>
                  );
                })}

                <button
                  type="button"
                  role="menuitem"
                  className="gs-choice-row relative mt-0.5 flex !min-h-7 w-full items-center justify-center !rounded-md !px-5 !py-1 text-center !text-[10px] leading-none text-text-secondary/85"
                  onClick={() => {
                    setDraftSubjectId("all");
                    setDraftMonth("all");
                    setFilterSubjectId("all");
                    setFilterMonth("all");
                    setFilterOpen(false);
                  }}
                >
                  Reset
                </button>
              </Menu>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
