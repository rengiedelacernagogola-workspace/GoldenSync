"use client";

// WHAT: Main layout wrapper composing all 4 Attendance sections + Log Attendance button.
// HOW: Fetches /api/attendance/holidays and /api/attendance/summary on mount and refreshes after logging.
// SCREEN: Content area of /attendance (responsive from 320px phone to 2560px+ desktop).
// RISK: Low — coordinates child components and API fetches.

import { Plus, SlidersHorizontal } from "lucide-react";
import * as React from "react";
import { createPortal } from "react-dom";

import { Banner, Button, Modal } from "@/components/core";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { AbsencesBySubject } from "@/components/features/attendance/absences-by-subject";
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
  // WHAT: Subject + Month filter for the combined Last Absent / Last Subject Attended card (configured via popup modal). RISK: Low.
  const [filterOpen, setFilterOpen] = React.useState(false);
  const [filterSubjectId, setFilterSubjectId] = React.useState<string>("all");
  const [filterMonth, setFilterMonth] = React.useState<string>("all");
  const [draftSubjectId, setDraftSubjectId] = React.useState<string>("all");
  const [draftMonth, setDraftMonth] = React.useState<string>("all");
  // WHAT: Ref to ContributionGraph so logging attendance updates today's cell without full re-fetch.
  const graphRef = React.useRef<ContributionGraphHandle | null>(null);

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

  const activeFilterLabel = React.useMemo(() => {
    const parts: string[] = [];
    if (filterSubjectId !== "all") {
      const found = subjects.find((s) => s.id === filterSubjectId);
      if (found) parts.push(found.code);
    }
    if (filterMonth !== "all") {
      const found = monthOptions.find((m) => m.value === filterMonth);
      if (found) parts.push(found.label.slice(0, 3));
    }
    return parts.length > 0 ? parts.join(" · ") : "Filter";
  }, [filterSubjectId, filterMonth, subjects, monthOptions]);

  const hasActiveFilter = filterSubjectId !== "all" || filterMonth !== "all";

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

  return (
    <div className="gs-fade-up flex w-full min-w-0 flex-1 flex-col gap-space-6">
      <div className="gs-glass flex flex-col gap-space-4 rounded-[24px] px-space-4 py-space-4 sm:flex-row sm:items-center sm:justify-between sm:px-space-6 sm:py-space-5">
        <div className="flex flex-col gap-space-1">
          <h2 className="text-heading-md text-text-primary">
            Attendance overview
          </h2>
          <p className="text-body-sm text-text-secondary">
            Upcoming holidays, recent classes, and absences by subject.
          </p>
        </div>

        <Button
          variant="Primary"
          size="md"
          className="w-full shrink-0 sm:w-fit"
          disabled={!signedIn || subjects.length === 0}
          onClick={() => setLogOpen(true)}
        >
          <Plus className="size-4" aria-hidden />
          Log attendance
        </Button>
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
        {/* WHAT: Combined card split horizontally — top half holds Filter + Last Absent & Last Subject Attended side-by-side; bottom half stays empty. RISK: Low. */}
        <div className="gs-glass flex min-h-56 w-full flex-col overflow-hidden rounded-[24px] p-space-3 sm:p-space-4">
          <div className="flex flex-1 flex-col justify-center gap-2 pb-2">
            <div className="flex w-full items-center justify-center">
              <button
                type="button"
                onClick={() => {
                  setDraftSubjectId(filterSubjectId);
                  setDraftMonth(filterMonth);
                  setFilterOpen(true);
                }}
                className={`gs-float-btn inline-flex items-center gap-1 rounded-full bg-white/[0.06] px-2.5 py-0.5 text-[11px] font-semibold transition-colors ${
                  hasActiveFilter
                    ? "!border-brand-gold/55 bg-accent-glass-bg text-brand-gold"
                    : "text-text-secondary hover:text-text-primary"
                }`}
              >
                <SlidersHorizontal className="size-3" aria-hidden />
                <span>{activeFilterLabel}</span>
              </button>
            </div>
            <div className="grid w-full grid-cols-2 divide-x divide-border-subtle">
              <div className="min-w-0 pr-2">
                <LastAbsentBox
                  lastAbsent={summary?.last_absent ?? null}
                  loading={loading}
                  embedded
                />
              </div>
              <div className="min-w-0 pl-2">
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
          <div className="min-h-20 flex-1" aria-hidden="true" />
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
        onClose={() => setLogOpen(false)}
        onSaved={() => {
          onToast("Attendance logged.");
          void loadAll();
          void graphRef.current?.refreshToday();
        }}
        onError={(msg) => onToast(msg, "Error")}
      />

      {filterOpen && typeof document !== "undefined"
        ? createPortal(
            <div
              className="gs-overlay-backdrop fixed inset-0 z-[120] flex items-center justify-center overflow-y-auto p-space-4"
              onClick={(e) => {
                if (e.target === e.currentTarget) setFilterOpen(false);
              }}
            >
              <Modal
                title="Filter attendance"
                description="Filter by subject and month."
                onClose={() => setFilterOpen(false)}
                className="max-w-md"
                footer={
                  <>
                    <Button
                      variant="Secondary"
                      size="md"
                      onClick={() => {
                        setDraftSubjectId("all");
                        setDraftMonth("all");
                        setFilterSubjectId("all");
                        setFilterMonth("all");
                        setFilterOpen(false);
                      }}
                    >
                      Reset
                    </Button>
                    <Button
                      variant="Primary"
                      size="md"
                      onClick={() => {
                        setFilterSubjectId(draftSubjectId);
                        setFilterMonth(draftMonth);
                        setFilterOpen(false);
                      }}
                    >
                      Apply
                    </Button>
                  </>
                }
              >
                <div className="grid w-full grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="flex min-w-0 flex-col gap-1.5">
                    <span className="text-caption leading-none font-medium text-text-secondary">
                      Subject
                    </span>
                    <Select
                      value={draftSubjectId}
                      onValueChange={(val) => setDraftSubjectId(val ?? "all")}
                    >
                      <SelectTrigger className="h-9 min-h-9 w-full rounded-[12px]">
                        <SelectValue placeholder="All subjects">
                          {draftSubjectId === "all"
                            ? "All subjects"
                            : (subjects.find((s) => s.id === draftSubjectId)
                                ?.code ?? "All subjects")}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All subjects</SelectItem>
                        {subjects.map((s) => (
                          <SelectItem key={s.id} value={s.id}>
                            {s.code}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="flex min-w-0 flex-col gap-1.5">
                    <span className="text-caption leading-none font-medium text-text-secondary">
                      Month ({currentYear})
                    </span>
                    <Select
                      value={draftMonth}
                      onValueChange={(val) => setDraftMonth(val ?? "all")}
                    >
                      <SelectTrigger className="h-9 min-h-9 w-full rounded-[12px]">
                        <SelectValue placeholder="All months">
                          {draftMonth === "all"
                            ? "All months"
                            : (monthOptions.find((m) => m.value === draftMonth)
                                ?.label ?? "All months")}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All months</SelectItem>
                        {monthOptions.map((m) => (
                          <SelectItem key={m.value} value={m.value}>
                            {m.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </Modal>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
