"use client";

// WHAT: Edit weighting template (quizzes, exams, etc.) for grade math.
// SCREEN: /grading-system · same subject picker pattern as /calculator.
// EDIT: GradingTemplatePanel holds the actual form fields.

/**
 * Grading System — Subject.grading template editor (sidebar Grading System).
 * FLOW: sidebar calculator → GradingTemplatePanel only.
 */

import { useRouter, useSearchParams } from "next/navigation";
import * as React from "react";

import {
  AppShell,
  EmptyState,
  MobileBottomDock,
  PageLoader,
  type SidebarActiveId,
} from "@/components/core";
import { GradingTemplatePanel } from "@/components/features/calculator/grading-template-panel";
import {
  AccountContentEmpty,
  isAccountContentBlocked,
} from "@/components/features/subjects/account-content-empty";
import { appendixA } from "@/copy";
import { goldenSyncSeed } from "@/data/seed";
import { useAccountContentGate } from "@/hooks/use-account-content-gate";
import { useLiveData } from "@/hooks/use-live-data";
import { pathForNav } from "@/lib/nav";
import { useProtoActions, useSubjectSelected } from "@/state";

/** Grading System page body — needs Suspense for useSearchParams. */
// KEEP: Nearly mirrors calculator/page.tsx — change both if subject selection changes.
function GradingSystemBody() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const live = useLiveData();
  const { gate, subjectSelected: gateHasSubjects } = useAccountContentGate();
  const blocked = isAccountContentBlocked(gate);
  const subjectSelected = useSubjectSelected();
  const { setSubjectSelected } = useProtoActions();
  const seedActive = goldenSyncSeed.subjects.find((s) => s.isActive);
  const querySubject = searchParams.get("subject");

  const liveSubjects = live.subjects.map((s) => ({
    id: s.id,
    code: s.courseCode,
    title: s.title,
  }));
  const useLive = live.signedIn && liveSubjects.length > 0;
  const liveSubjectId =
    (querySubject && liveSubjects.some((s) => s.id === querySubject)
      ? querySubject
      : null) ??
    liveSubjects[0]?.id ??
    null;
  /* Seed only for unsigned demo — never under a signed-in empty semester. */
  const active = useLive
    ? (liveSubjects.find((s) => s.id === liveSubjectId) ?? liveSubjects[0])
    : live.signedIn
      ? null
      : seedActive;

  const [collapsed, setCollapsed] = React.useState(false);

  React.useEffect(() => {
    if (useLive && liveSubjectId) {
      setSubjectSelected(true);
      router.replace(
        `/grading-system?subject=${encodeURIComponent(liveSubjectId)}`,
      );
    }
  }, [useLive, liveSubjectId, router, setSubjectSelected]);

  function handleNav(id: SidebarActiveId) {
    const path = pathForNav(id, active?.id ?? liveSubjectId ?? undefined);
    if (path) router.push(path);
  }

  return (
    <>
      {/* CHECK: AppShell activeId "calculator" — sidebar highlight may match Grade Calculator group. */}
      <AppShell
        sidebarVariant={collapsed ? "Collapsed" : "Expanded"}
        subjectSelected={gateHasSubjects && Boolean(active)}
        activeId="calculator"
        activeSubjectId={gateHasSubjects ? (active?.id ?? liveSubjectId) : null}
        subjectCode={gateHasSubjects ? active?.code : undefined}
        subjectTitle={gateHasSubjects ? active?.title : undefined}
        onToggleCollapse={() => setCollapsed((c) => !c)}
        onNav={handleNav}
        topBar={{
          title: "Grading System",
          semesterLabel: (() => {
            const s = live.semesters.find(
              (x) => x.id === live.activeSemesterId,
            );
            return s
              ? `Year ${s.yearLevel} · ${s.label}`
              : goldenSyncSeed.semester.label;
          })(),
          hideAddSubject: true,
        }}
      >
        {gate === "loading" ? (
          <div className="flex min-h-[55dvh] w-full flex-1 items-center justify-center">
            <PageLoader label="Loading grading system…" />
          </div>
        ) : blocked ? (
          <AccountContentEmpty kind={gate} />
        ) : !subjectSelected || !active ? (
          <EmptyState
            title="No subject selected"
            body={appendixA.calculator.empty}
            actionLabel="Add Subject"
            onAction={() => router.push("/dashboard")}
          />
        ) : (
          <div className="relative flex w-full min-w-0 flex-col gap-space-6">
            {/* WHAT: Phone wraps context at ≥12px; sm+ overline. */}
            <div className="gs-glass w-full max-w-full rounded-full px-2.5 py-2 sm:px-space-6 sm:py-space-3">
              <p className="text-balance text-center text-xs font-semibold uppercase leading-snug tracking-wide text-text-primary sm:text-overline sm:leading-[var(--text-overline--line-height)] sm:tracking-[var(--text-overline--letter-spacing)] sm:text-text-muted">
                {active.code} ·{" "}
                {(() => {
                  const s = live.semesters.find(
                    (x) => x.id === live.activeSemesterId,
                  );
                  return s
                    ? `Year ${s.yearLevel} · ${s.label}`
                    : goldenSyncSeed.semester.label;
                })()}
                {useLive ? " · Live" : ""}
              </p>
            </div>

            <GradingTemplatePanel
              key={useLive ? (liveSubjectId ?? "none") : (active.id ?? "seed")}
              subjectId={useLive ? liveSubjectId : null}
              live={Boolean(useLive && liveSubjectId)}
            />
          </div>
        )}
      </AppShell>

      <MobileBottomDock
        subjectSelected={gateHasSubjects && Boolean(active)}
        activeId="calculator"
        activeSubjectId={
          gateHasSubjects ? (active?.id ?? liveSubjectId) : null
        }
        subjectCode={gateHasSubjects ? active?.code : undefined}
        subjectTitle={gateHasSubjects ? active?.title : undefined}
        onNav={handleNav}
      />
    </>
  );
}

/** Grading System template page. */
export default function GradingSystemPage() {
  return (
    <React.Suspense
      fallback={<PageLoader fullScreen label="Loading grading system…" />}
    >
      <GradingSystemBody />
    </React.Suspense>
  );
}
