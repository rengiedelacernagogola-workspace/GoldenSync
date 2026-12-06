"use client";

// WHAT: Main home screen — grid of subject cards after sign-in.
// SCREEN: Route /dashboard inside the app shell (sidebar + top bar).
// HOW: Client component — uses React hooks and browser APIs.

/**
 * Dashboard — subject grid (Figma P2/Dashboard `69:2019`+, UI-070).
 * FLOW: shell → cards → Overview · Add Subject modal · EmptySubjects / Loading.
 * Proto: hasSemester · subjectCount · subjectSelected.
 */

import { BookOpen } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import * as React from "react";

import { SessionModals } from "@/components/auth/session-modals";
import {
  AppShell,
  Banner,
  Button,
  EmptyState,
  MobileBottomDock,
  Skeleton,
  SubjectCard,
  ToastHost,
  type SidebarActiveId,
  type ToastItem,
} from "@/components/core";
import { ThisWeekStrip } from "@/components/features/dashboard/this-week-strip";
import { SetupEmptyWizard } from "@/components/features/onboarding/setup-empty-wizard";
import {
  openAddSubjectModal,
  readPreferredSubjectId,
  SUBJECT_SELECTED_EVENT,
  type SubjectSelectedDetail,
} from "@/lib/events/app-events";
import {
  SubjectCardEditModal,
  cardEditValuesFromDetail,
} from "@/components/features/subject/subject-card-edit-modal";
import { goldenSyncSeed } from "@/data/seed";
import { getActiveSemester, useLiveData } from "@/hooks/use-live-data";
import {
  formatSemesterDisplayLabel,
} from "@/lib/domain/semester-year";
import { pushActivity } from "@/lib/activity/activity-log";
import { ApiClientError } from "@/lib/api/client";
import {
  fetchScheduleClasses,
  type ScheduleClassDto,
} from "@/lib/api/schedule";
import {
  fetchSubjectDetail,
  restoreSubject,
  type SubjectDetailDto,
} from "@/lib/api/subjects";
import { estimateSubjectGrade } from "@/lib/domain/estimated-subject-grade";
import { computeSemesterGwa } from "@/lib/domain/semester-gwa";
import {
  formatInstructorName,
  latestOngoingTask,
  parseFaculty,
  remainingContactHours,
} from "@/lib/domain/faculty";
import {
  summarizeNextClass,
  summarizeThisWeekPlan,
} from "@/lib/domain/this-week-strip";
import { performSoftLogout } from "@/lib/auth/soft-lock";
import { PageLoader } from "@/components/ui/peg-top-loader";
import { pathForNav } from "@/lib/nav";
import {
  useHasSemester,
  useProtoActions,
  useSubjectCount,
  useSubjectSelected,
} from "@/state";

/** Dashboard body — Suspense for useSearchParams. */
// WHAT: Holds all dashboard logic and UI (not the loading wrapper).
// HOW: Wrapped in Suspense because useSearchParams needs it in Next.js.
function DashboardBody() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const live = useLiveData();
  const hasSemester = useHasSemester();
  const subjectCount = useSubjectCount();
  const subjectSelected = useSubjectSelected();
  const { setSessionActive } = useProtoActions();

  // WHAT: Local UI state — drawers, modals, toasts, which subject is selected.
  // EDIT: Add new modals here with useState; wire onClose in JSX below.
  const [collapsed, setCollapsed] = React.useState(false);
  const [activeNav, setActiveNav] = React.useState<SidebarActiveId>("home");
  const [toasts, setToasts] = React.useState<ToastItem[]>([]);
  const [selectedLiveId, setSelectedLiveId] = React.useState<string | null>(
    null,
  );
  const [activityTick, setActivityTick] = React.useState(0);
  const [detailById, setDetailById] = React.useState<
    Record<string, SubjectDetailDto>
  >({});
  const [editSubjectId, setEditSubjectId] = React.useState<string | null>(null);
  /** Bump when calculator scores may have changed (focus / storage). */
  const [scoresTick, setScoresTick] = React.useState(0);
  const [scheduleRows, setScheduleRows] = React.useState<ScheduleClassDto[]>(
    [],
  );

  React.useEffect(() => {
    function bumpScores() {
      setScoresTick((n) => n + 1);
    }
    window.addEventListener("focus", bumpScores);
    window.addEventListener("storage", bumpScores);
    window.addEventListener("gs-calculator-scores", bumpScores);
    return () => {
      window.removeEventListener("focus", bumpScores);
      window.removeEventListener("storage", bumpScores);
      window.removeEventListener("gs-calculator-scores", bumpScores);
    };
  }, []);

  /* WHAT: Subject switcher on hub — select in place (no Overview redirect). */
  React.useEffect(() => {
    const preferred = readPreferredSubjectId();
    if (preferred) setSelectedLiveId(preferred);

    function onSubjectSelected(e: Event) {
      const detail = (e as CustomEvent<SubjectSelectedDetail>).detail;
      if (detail?.subjectId) setSelectedLiveId(detail.subjectId);
    }
    window.addEventListener(SUBJECT_SELECTED_EVENT, onSubjectSelected);
    return () => {
      window.removeEventListener(SUBJECT_SELECTED_EVENT, onSubjectSelected);
    };
  }, []);

  React.useEffect(() => {
    if (!live.signedIn) {
      const handle = window.setTimeout(() => setScheduleRows([]), 0);
      return () => window.clearTimeout(handle);
    }
    let cancelled = false;
    const handle = window.setTimeout(() => {
      void (async () => {
        try {
          const rows = await fetchScheduleClasses();
          if (!cancelled) setScheduleRows(rows);
        } catch {
          if (!cancelled) setScheduleRows([]);
        }
      })();
    }, 0);
    return () => {
      cancelled = true;
      window.clearTimeout(handle);
    };
  }, [live.signedIn, live.subjects.length]);

  function logActivity(
    entry: Parameters<typeof pushActivity>[0],
  ) {
    void pushActivity(entry).then(() => setActivityTick((n) => n + 1));
  }

  /** Real API subjects only — never fall back to seed while signed in. */
  // WHAT: Chooses live API data vs demo seed for the subject grid.
  // HOW: Signed in + at least one semester → fetch real subjects.
  // RISK: Medium — wrong branch shows demo data to signed-in users.
  const useLiveSubjects = live.signedIn && live.semesters.length > 0;
  const activeSemester = getActiveSemester(live);
  const showLiveShell = live.signedIn;
  const semesterReady = showLiveShell
    ? live.semesters.length > 0
    : hasSemester;
  const pastSemester = showLiveShell && live.isActiveSemesterPast;

  function formatDateLabel(iso: string | null | undefined): string {
    if (!iso) return "—";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "—";
    return d.toLocaleDateString("en-PH", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  }

  React.useEffect(() => {
    if (!useLiveSubjects || live.subjects.length === 0) {
      const handle = window.setTimeout(() => setDetailById({}), 0);
      return () => window.clearTimeout(handle);
    }
    let cancelled = false;
    const handle = window.setTimeout(() => {
      void (async () => {
        const entries = await Promise.all(
          live.subjects.map(async (s) => {
            try {
              const detail = await fetchSubjectDetail(s.id);
              return [s.id, detail] as const;
            } catch {
              return null;
            }
          }),
        );
        if (!cancelled) {
          const next: Record<string, SubjectDetailDto> = {};
          for (const entry of entries) {
            if (entry) next[entry[0]] = entry[1];
          }
          setDetailById(next);
        }
      })();
    }, 0);
    return () => {
      cancelled = true;
      window.clearTimeout(handle);
    };
  }, [useLiveSubjects, live.subjects]);

  // WHAT: Normalized list for SubjectCard — one object per tile on the grid.
  // HOW: Maps API or seed rows and enriches with checklist, faculty, grade estimate.
  const gridSubjects = showLiveShell
    ? live.subjects
        .map((s, i) => {
          const detail = detailById[s.id];
          const faculty = parseFaculty(detail?.faculty ?? s.faculty);
          /** Progress follows Learning Plan week numbers (not a fixed 18). */
          const planWeekNumbers = [
            ...new Set(
              (detail?.planWeeks ?? []).map((w) => w.weekNumber),
            ),
          ];
          const weeksTotal = planWeekNumbers.length;
          const doneWeekNumbers = new Set(
            (detail?.checklist ?? [])
              .filter((c) => c.done)
              .map((c) => c.weekNumber),
          );
          const weeksDone = planWeekNumbers.filter((n) =>
            doneWeekNumbers.has(n),
          ).length;
          const coCount =
            detail?.outcomes.filter((o) => o.kind === "CO").length ?? 0;
          const start =
            detail?.semesterStartDate ?? activeSemester?.startDate ?? null;
          const end =
            detail?.semesterEndDate ?? activeSemester?.endDate ?? null;
          return {
            id: s.id,
            code: s.courseCode,
            title: detail?.title ?? s.title,
            units: Number(detail?.units ?? s.units) || 0,
            prerequisite: detail?.prerequisite ?? s.prerequisite ?? "",
            effectivity: detail?.effectivity ?? s.effectivity ?? "",
            fieldOfStudy: detail?.fieldOfStudy ?? s.fieldOfStudy ?? null,
            weeksDone,
            weeksTotal,
            latestTask: detail
              ? latestOngoingTask({
                  checklist: detail.checklist,
                  planWeeks: detail.planWeeks,
                })
              : "—",
            instructorLabel: formatInstructorName(faculty),
            college: faculty.college,
            consultation: faculty.consultation,
            courseOutcomeCount: coCount,
            contactHoursTotal: faculty.estimatedContactHours,
            contactHoursRemaining: remainingContactHours(
              faculty.estimatedContactHours,
              start,
              end,
            ),
            semesterStartLabel: formatDateLabel(start),
            semesterEndLabel: formatDateLabel(end),
            facultyRaw: detail?.faculty ?? s.faculty,
            estimatedGrade: estimateSubjectGrade(
              s.id,
              detail?.grading ?? s.grading ?? null,
            ),
            isActive:
              selectedLiveId != null ? s.id === selectedLiveId : i === 0,
          };
        })
    : goldenSyncSeed.subjects.map((s, i) => ({
          id: s.id,
          code: s.code,
          title: s.title,
          units: s.units,
          prerequisite: goldenSyncSeed.activeSubject.prerequisite,
          effectivity: goldenSyncSeed.activeSubject.effectivity,
          fieldOfStudy: null,
          weeksDone: s.weeksDone,
          weeksTotal: s.weeksTotal,
          latestTask: "Week 13 · Secure session handling",
          instructorLabel: goldenSyncSeed.activeSubject.facultyBlurb,
          college: "",
          consultation: "",
          courseOutcomeCount: goldenSyncSeed.activeSubject.outcomes.length,
          contactHoursTotal: 54,
          contactHoursRemaining: remainingContactHours(
            54,
            goldenSyncSeed.semester.startIso,
            goldenSyncSeed.semester.endIso,
          ),
          semesterStartLabel: formatDateLabel(goldenSyncSeed.semester.startIso),
          semesterEndLabel: formatDateLabel(goldenSyncSeed.semester.endIso),
          facultyRaw: {
            title: "" as const,
            name: goldenSyncSeed.activeSubject.facultyBlurb,
            college: "",
            consultation: "",
            estimatedContactHours: 54,
          },
          estimatedGrade: estimateSubjectGrade(s.id, null, {
            allowDefaultTemplate: true,
          }),
          isActive:
            selectedLiveId != null ? s.id === selectedLiveId : i === 0,
        }));
  // CHECK: scoresTick read here so grade estimates refresh after storage/focus events.
  void scoresTick;
  const active =
    gridSubjects.find((s) => s.isActive) ?? gridSubjects[0] ?? undefined;
  const semester = activeSemester
    ? formatSemesterDisplayLabel(
        activeSemester.label,
        activeSemester.yearLevel,
      )
    : goldenSyncSeed.semester.label;
  const editingCard = editSubjectId
    ? gridSubjects.find((s) => s.id === editSubjectId)
    : null;
  const emptySubjects = showLiveShell
    ? live.ready && semesterReady && gridSubjects.length === 0
    : subjectCount === 0 || gridSubjects.length === 0;
  const hideAddInBar = emptySubjects || pastSemester;

  const activeDetail = active ? detailById[active.id] : undefined;
  const thisWeekPlan = summarizeThisWeekPlan({
    startDateISO:
      activeDetail?.semesterStartDate ??
      activeSemester?.startDate ??
      (showLiveShell ? null : goldenSyncSeed.semester.startIso) ??
      null,
    endDateISO:
      activeDetail?.semesterEndDate ??
      activeSemester?.endDate ??
      (showLiveShell ? null : goldenSyncSeed.semester.endIso) ??
      null,
    planWeeks: (activeDetail?.planWeeks ?? []).map((w) => ({
      weekNumber: w.weekNumber,
      topic: w.topic ?? null,
    })),
    subjectCode: active?.code,
    skippedWeeks: showLiveShell
      ? (activeSemester?.skippedWeeks ?? [])
      : (goldenSyncSeed.semester.skippedWeeks ?? []),
  });
  const thisWeekClass = summarizeNextClass(scheduleRows);
  /* WHAT: Semester GWA from all subject estimates (unit-weighted). HOW: numerical × units. RISK: Low */
  const semesterGwa = computeSemesterGwa(
    gridSubjects.map((s) => ({
      units: s.units,
      numerical: s.estimatedGrade?.numerical ?? null,
    })),
  );
  /* Loading skeleton via ?loading=1 — avoid setState-in-effect */
  const loading =
    searchParams.get("loading") === "1" || (showLiveShell && !live.ready);

  function pushToast(
    message: string,
    opts?: {
      variant?: ToastItem["variant"];
      actionLabel?: string;
      onAction?: () => void;
      durationMs?: number;
    },
  ) {
    const id = `t-${Date.now()}`;
    setToasts((prev) => [
      ...prev,
      {
        id,
        message,
        variant: opts?.variant ?? "Success",
        actionLabel: opts?.actionLabel,
        onAction: opts?.onAction,
      },
    ]);
    window.setTimeout(
      () => setToasts((prev) => prev.filter((t) => t.id !== id)),
      opts?.durationMs ?? 4000,
    );
  }

  function openAdd() {
    if (pastSemester) {
      pushToast("Past semesters are view-only.");
      return;
    }
    openAddSubjectModal();
  }

  // WHAT: Sidebar / drawer navigation and special actions (add, logout).
  // HOW: Some ids open modals; others call router.push via pathForNav.
  function handleNav(id: SidebarActiveId) {
    setActiveNav(id);
    if (id === "add-subject") {
      openAdd();
      return;
    }
    if (id === "logout") {
      // WHAT: Soft lock — keep Clerk session for 10 min; resume without password.
      setSessionActive(false);
      performSoftLogout((url) => router.push(url));
      return;
    }
    const subjectId =
      active?.id ??
      selectedLiveId ??
      (useLiveSubjects ? live.subjects[0]?.id : undefined);
    const path = pathForNav(id, subjectId);
    if (path) router.push(path);
  }

  return (
    <>
      <AppShell
        sidebarVariant={collapsed ? "Collapsed" : "Expanded"}
        subjectSelected={subjectSelected && !emptySubjects}
        activeId={activeNav}
        activeSubjectId={active?.id ?? selectedLiveId}
        subjectCode={emptySubjects ? "Subject Switcher" : active?.code}
        subjectTitle={emptySubjects ? "" : active?.title}
        switcherEnabled={showLiveShell || !emptySubjects}
        fullWidth
        onToggleCollapse={() => setCollapsed((c) => !c)}
        onNav={handleNav}
        topBar={{
          title: "Dashboard",
          hideAddSubject: hideAddInBar || !semesterReady,
          notificationsRefreshKey: activityTick,
          onAddSubject: openAdd,
        }}
        className="relative"
      >
        {/* WHAT: Full-width dashboard column (uses the whole screen). HOW: AppShell fullWidth removes the content cap; this column fills it. EDIT: Re-add a max-w here to cap width again. RISK: Low */}
        <div className="mx-auto flex w-full min-w-0 flex-col gap-space-6">
        {/* T/M: Add moves into body (DEC-059 / UI-121) */}
        <div className="flex w-full flex-col gap-space-3 sm:hidden">
          {!hideAddInBar && semesterReady ? (
            <Button
              variant="Primary"
              size="md"
              className="min-h-11 w-full"
              onClick={openAdd}
            >
              + Add Subject
            </Button>
          ) : null}
        </div>

        {/* Subject cards navigate to Overview */}
        {pastSemester && semesterReady ? (
          <Banner
            variant="Info"
            message="Past semester — view only."
            hasAction={false}
            className="mb-space-4 w-full"
          />
        ) : null}

        {live.error && showLiveShell ? (
          <EmptyState
            icon={<BookOpen />}
            title="Couldn’t load your subjects"
            body={live.error}
            actionLabel="Retry"
            onAction={() => live.refresh()}
          />
        ) : !semesterReady ? (
          <SetupEmptyWizard step="semester" />
        ) : loading ? (
          <div className="grid w-full grid-cols-1 gap-space-6 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            <Skeleton type="SubjectCard" />
            <Skeleton type="SubjectCard" />
            <Skeleton type="SubjectCard" />
          </div>
        ) : emptySubjects ? (
          pastSemester ? (
            <EmptyState
              icon={<BookOpen />}
              title="No subjects yet"
              body="This past semester has no active subjects."
              hasAction={false}
            />
          ) : (
            <SetupEmptyWizard step="subject" />
          )
        ) : (
          <>
          {!pastSemester &&
          active?.id &&
          (activeDetail?.planWeeks?.length ?? 0) === 0 ? (
            <SetupEmptyWizard
              step="plan"
              subjectId={active.id}
              className="mb-space-4 w-full"
            />
          ) : null}
          <ThisWeekStrip
            plan={thisWeekPlan}
            nextClass={thisWeekClass}
            semesterLabel={semester}
            gwa={semesterGwa}
            className="mb-space-4 w-full"
            onOpenPlan={() => {
              if (!active?.id) return;
              const path = pathForNav("checklist-plan", active.id);
              if (path) router.push(path);
            }}
            onOpenSchedule={() => {
              const path = pathForNav("my-schedule");
              if (path) router.push(path);
            }}
            onOpenCalculator={() => {
              if (!active?.id) return;
              const path = pathForNav("grade-calculator", active.id);
              if (path) router.push(path);
            }}
          />
          {/* WHAT: Responsive equal-height subject card grid. HOW: 1 col mobile, 2 tablet, 3 desktop, 4 on 2xl+ screens so the full width is used; items-stretch keeps card heights aligned. RISK: Low */}
          <div
            data-slot="gs-subject-grid"
            className="gs-fade-up grid w-full min-w-0 grid-cols-1 items-stretch gap-space-4 sm:gap-space-6 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4"
          >
            {gridSubjects.map((s, i) => (
              <SubjectCard
                key={s.id}
                code={s.code}
                title={s.title}
                semester={semester}
                units={s.units}
                weeksDone={s.weeksDone}
                weeksTotal={s.weeksTotal}
                active={s.isActive}
                prerequisite={s.prerequisite}
                fieldOfStudy={s.fieldOfStudy}
                semesterStartLabel={s.semesterStartLabel}
                semesterEndLabel={s.semesterEndLabel}
                latestTask={s.latestTask}
                instructorLabel={s.instructorLabel}
                college={s.college}
                consultation={s.consultation}
                courseOutcomeCount={s.courseOutcomeCount}
                contactHoursTotal={s.contactHoursTotal}
                contactHoursRemaining={s.contactHoursRemaining}
                estimatedGradePercent={s.estimatedGrade?.percent ?? null}
                estimatedGradeLabel={s.estimatedGrade?.percentLabel ?? null}
                estimatedGradeScale={s.estimatedGrade?.scaleLabel ?? null}
                estimatedGradeHasScores={
                  s.estimatedGrade?.hasScores ?? false
                }
                onEdit={
                  showLiveShell
                    ? () => {
                        setSelectedLiveId(s.id);
                        setEditSubjectId(s.id);
                      }
                    : undefined
                }
                onOngoingClick={() => {
                  setSelectedLiveId(s.id);
                  const path = pathForNav("checklist-plan", s.id);
                  if (path) router.push(path);
                }}
                className={
                  i === 0
                    ? "gs-stagger-1"
                    : i === 1
                      ? "gs-stagger-2"
                      : "gs-stagger-3"
                }
              />
            ))}
          </div>
          </>
        )}
        </div>
      </AppShell>

      {editingCard && showLiveShell ? (
        <SubjectCardEditModal
          open={editSubjectId != null}
          subjectId={editingCard.id}
          courseCode={editingCard.code}
          initial={cardEditValuesFromDetail({
            title: editingCard.title,
            units: editingCard.units,
            prerequisite: editingCard.prerequisite,
            effectivity: editingCard.effectivity,
            fieldOfStudy: editingCard.fieldOfStudy,
            faculty: editingCard.facultyRaw,
          })}
          onClose={() => setEditSubjectId(null)}
          onSaved={() => {
            live.refresh();
            pushToast("Subject card updated.");
            logActivity({
              kind: "subject",
              title: "Subject updated",
              detail: `${editingCard.code} · card details saved`,
              entity: "Subject",
              entityId: editingCard.id,
            });
          }}
          onDeleted={() => {
            const code = editingCard.code;
            const title = editingCard.title;
            const removedId = editingCard.id;
            if (selectedLiveId === removedId) setSelectedLiveId(null);
            setEditSubjectId(null);
            live.refresh();
            logActivity({
              kind: "subject",
              title: "Subject deleted",
              detail: `${code} · ${title}`.trim(),
              entity: "Subject",
              entityId: removedId,
            });
            pushToast("Subject deleted.", {
              durationMs: 10_000,
              actionLabel: "Undo",
              onAction: () => {
                void restoreSubject(removedId)
                  .then(() => {
                    live.refresh();
                    pushToast("Subject restored.");
                    logActivity({
                      kind: "subject",
                      title: "Subject restored",
                      detail: `${code} · ${title}`.trim(),
                      entity: "Subject",
                      entityId: removedId,
                    });
                  })
                  .catch((err: unknown) => {
                    pushToast(
                      err instanceof ApiClientError
                        ? err.message
                        : "Could not restore subject.",
                      { variant: "Error", durationMs: 6000 },
                    );
                  });
              },
            });
          }}
        />
      ) : null}

      <MobileBottomDock
        subjectSelected={subjectSelected && !emptySubjects}
        activeId={activeNav}
        activeSubjectId={active?.id ?? selectedLiveId}
        subjectCode={emptySubjects ? "Subject Switcher" : active?.code}
        subjectTitle={emptySubjects ? "" : active?.title}
        switcherEnabled={showLiveShell || !emptySubjects}
        onNav={handleNav}
      />

      <ToastHost
        toasts={toasts}
        onDismiss={(id) =>
          setToasts((prev) => prev.filter((t) => t.id !== id))
        }
      />

      <SessionModals />
    </>
  );
}

/** Dashboard — Default / Loading / EmptySubjects / NoSemester. */
// WHAT: Page entry — shows Suspense fallback until search params are ready.
// KEEP: Do not put heavy logic here; use DashboardBody instead.
export default function DashboardPage() {
  return (
    <React.Suspense
      fallback={<PageLoader fullScreen label="Loading…" />}
    >
      <DashboardBody />
    </React.Suspense>
  );
}
