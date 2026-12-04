"use client";

// WHAT: Subject home — course spec card + notes panel for one subject.
// SCREEN: Route /subjects/[subjectId]/overview with sidebar on "Overview".
// HOW: Client page; loads subject via useLiveSubject(subjectId from URL).

/**
 * Overview — subject home (Figma `128:183`, UI-090).
 * FLOW: Dashboard SubjectCard → Overview · Course spec + subject Notes.
 * RULE: Signed-in live id → GET /api/subjects/:id; else seed.
 */

import { useParams, useRouter } from "next/navigation";
import * as React from "react";

import {
  AppShell,
  Banner,
  Button,
  MobileDrawer,
  PageLoader,
  type SidebarActiveId,
} from "@/components/core";
import { CourseSpecCard } from "@/components/features/overview/course-spec-card";
import { OverviewCoProgress } from "@/components/features/overview/overview-co-progress";
import { SubjectNotesPanel } from "@/components/features/overview/subject-notes-panel";
import { SyllabusLegalNotice } from "@/components/legal/syllabus-legal-notice";
import {
  AccountContentEmpty,
  isAccountContentBlocked,
} from "@/components/features/subjects/account-content-empty";
import { useAccountContentGate } from "@/hooks/use-account-content-gate";
import { useLiveSubject } from "@/hooks/use-live-subject";
import { pushActivity, type ActivityKind } from "@/lib/activity/activity-log";
import { estimateCoProgress } from "@/lib/domain/estimated-subject-grade";
import { openSyllabusResync } from "@/lib/events/app-events";
import { pathForNav } from "@/lib/nav";

/** Inner overview — Suspense for useParams. */
// WHAT: Main overview UI — shell, banners, CourseSpecCard, SubjectNotesPanel.
// HOW: useParams reads [subjectId]; defaults to "ite-14" if missing (demo).
function OverviewBody() {
  const params = useParams();
  const router = useRouter();
  const subjectId = String(params.subjectId ?? "ite-14");
  const { gate, subjectSelected } = useAccountContentGate();
  const subject = useLiveSubject(subjectId);
  const blocked = isAccountContentBlocked(gate);

  const [collapsed, setCollapsed] = React.useState(false);
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const [activityTick, setActivityTick] = React.useState(0);
  /** Bump when calculator scores may have changed (focus / storage). */
  const [scoresTick, setScoresTick] = React.useState(0);
  // WHAT: activityTick bumps top-bar notifications after saves in child cards.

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

  function handleNav(id: SidebarActiveId) {
    const path = pathForNav(id, subjectSelected ? subject.id : undefined);
    if (path) router.push(path);
  }

  void scoresTick;
  const coProgress = estimateCoProgress(
    subject.id,
    subject.detail?.grading ?? null,
    subject.live ? undefined : { allowDefaultTemplate: true },
  );

  // WHAT: Writes activity log entry then bumps notificationsRefreshKey on top bar.
  function notifyActivity(entry: {
    kind: ActivityKind;
    title: string;
    detail: string;
  }) {
    void pushActivity({
      ...entry,
      entity: "Subject",
      entityId: subject.id,
    }).then(() => setActivityTick((n) => n + 1));
  }

  return (
    <>
      <AppShell
        sidebarVariant={collapsed ? "Collapsed" : "Expanded"}
        subjectSelected={subjectSelected}
        activeId="overview"
        activeSubjectId={subjectSelected ? subject.id : null}
        subjectCode={subjectSelected ? subject.code : undefined}
        subjectTitle={subjectSelected ? subject.title : undefined}
        onToggleCollapse={() => setCollapsed((c) => !c)}
        onNav={handleNav}
        topBar={{
          title: "Overview",
          semesterLabel: subjectSelected ? subject.semesterLabel : "",
          hideAddSubject: true,
          hideSemester: true,
          notificationsRefreshKey: activityTick,
          onMenuClick: () => setDrawerOpen(true),
        }}
      >
        {gate === "loading" || (!blocked && !subject.ready) ? (
          <div className="flex min-h-[55dvh] w-full flex-1 items-center justify-center">
            <PageLoader label="Loading overview…" />
          </div>
        ) : blocked ? (
          <AccountContentEmpty kind={gate} />
        ) : (
          <div className="gs-fade-up flex w-full flex-col gap-space-6">
            {/* WHAT: Floating tinted glass page header strip for Overview context and PDF update action. RISK: Low */}
            <div className="gs-glass flex w-full flex-col gap-space-3 rounded-[24px] p-space-4 sm:p-space-6">
              <p className="text-overline uppercase text-text-muted">
                {subject.code} · {subject.semesterLabel}
                {subject.live ? " · Live" : ""}
                {subject.semesterPast ? " · Past" : ""}
              </p>

              {subject.live && !subject.semesterPast ? (
                <div className="flex flex-wrap items-center justify-between gap-space-3">
                  <p className="text-body-sm text-text-secondary">
                    Refresh plan topics and outcomes from a new syllabus PDF
                    without losing week notes when the course code matches.
                  </p>
                  <Button
                    variant="Secondary"
                    size="sm"
                    onClick={() => openSyllabusResync(subject.id)}
                  >
                    Update from PDF
                  </Button>
                </div>
              ) : null}
            </div>

            {/* SCREEN: Past semester banner — read-only mode for all edits below. */}
            {subject.semesterPast ? (
              <Banner
                variant="Info"
                message="Past semester — view only."
                hasAction={false}
                className="w-full"
              />
            ) : null}

            <div className="flex w-full min-w-0 flex-col gap-space-4 sm:gap-space-6">
              <SyllabusLegalNotice courseCode={subject.code} />

              <CourseSpecCard
                subjectId={subject.id}
                live={subject.live}
                readOnly={subject.semesterPast}
                code={subject.code}
                title={subject.title}
                units={subject.units}
                prerequisite={subject.prerequisite}
                effectivity={subject.effectivity}
                semesterLabel={subject.semesterLabel}
                policies={subject.detail?.policies ?? null}
                faculty={subject.detail?.faculty ?? null}
                onSaved={() => subject.refresh()}
                onActivity={notifyActivity}
              />

              <OverviewCoProgress
                progress={coProgress}
                onOpenCalculator={() => {
                  const path = pathForNav("grade-calculator", subject.id);
                  if (path) router.push(path);
                }}
              />

              <SubjectNotesPanel
                subjectId={subject.id}
                live={subject.live}
                readOnly={subject.semesterPast}
                ready={subject.ready}
                onActivity={notifyActivity}
              />
            </div>
          </div>
        )}
      </AppShell>

      <MobileDrawer
        open={drawerOpen}
        subjectSelected={subjectSelected}
        activeId="overview"
        activeSubjectId={subjectSelected ? subject.id : null}
        subjectCode={subjectSelected ? subject.code : undefined}
        subjectTitle={subjectSelected ? subject.title : undefined}
        onClose={() => setDrawerOpen(false)}
        onNav={handleNav}
      />
    </>
  );
}

/** Overview page — Suspense for dynamic subjectId. */
// KEEP: Thin wrapper — put logic in OverviewBody, not here.
export default function OverviewPage() {
  return (
    <React.Suspense
      fallback={
        <div className="bg-ambient flex min-h-screen items-center justify-center bg-bg-base text-body-sm text-text-muted">
          Loading overview…
        </div>
      }
    >
      <OverviewBody />
    </React.Suspense>
  );
}
