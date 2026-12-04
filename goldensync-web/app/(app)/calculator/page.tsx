"use client";

// WHAT: Enter assessment scores and see course outcome (CO) grades.
// SCREEN: /calculator · optional ?subject= id in URL for which course.
// HOW: Picks live subject from query or first in semester; else seed demo.

/**
 * Grade Calculator — live CO score entry (sidebar Grade Calculator).
 * FLOW: sidebar grade-calculator → GradeCalculatorPanel.
 */

import { useRouter, useSearchParams } from "next/navigation";
import * as React from "react";

import {
  AppShell,
  EmptyState,
  MobileDrawer,
  PageLoader,
  type SidebarActiveId,
} from "@/components/core";
import { GradeCalculatorPanel } from "@/components/features/calculator/grade-calculator-panel";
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

/** Calculator page body — needs Suspense for useSearchParams. */
// WHAT: Shell + empty states + GradeCalculatorPanel for the active subject.
function CalculatorBody() {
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
  const [drawerOpen, setDrawerOpen] = React.useState(false);

  // WHAT: Keeps URL ?subject= in sync so refresh and sidebar share same course.
  // RISK: router.replace on every liveSubjectId change may feel aggressive in QA.
  React.useEffect(() => {
    if (useLive && liveSubjectId) {
      setSubjectSelected(true);
      router.replace(`/calculator?subject=${encodeURIComponent(liveSubjectId)}`);
    }
  }, [useLive, liveSubjectId, router, setSubjectSelected]);

  function handleNav(id: SidebarActiveId) {
    const path = pathForNav(id, active?.id ?? liveSubjectId ?? undefined);
    if (path) router.push(path);
  }

  return (
    <>
      <AppShell
        sidebarVariant={collapsed ? "Collapsed" : "Expanded"}
        subjectSelected={gateHasSubjects && Boolean(active)}
        activeId="grade-calculator"
        activeSubjectId={gateHasSubjects ? (active?.id ?? liveSubjectId) : null}
        subjectCode={gateHasSubjects ? active?.code : undefined}
        subjectTitle={gateHasSubjects ? active?.title : undefined}
        onToggleCollapse={() => setCollapsed((c) => !c)}
        onNav={handleNav}
        topBar={{
          title: "Grade Calculator",
          semesterLabel: (() => {
            const s = live.semesters.find(
              (x) => x.id === live.activeSemesterId,
            );
            return s
              ? `Year ${s.yearLevel} · ${s.label}`
              : goldenSyncSeed.semester.label;
          })(),
          hideAddSubject: true,
          onMenuClick: () => setDrawerOpen(true),
        }}
      >
        {gate === "loading" ? (
          <div className="flex min-h-[55dvh] w-full flex-1 items-center justify-center">
            <PageLoader label="Loading grade calculator…" />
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
            {/* WHAT: Floating tinted glass context strip for Grade Calculator page. RISK: Low */}
            <div className="gs-glass rounded-[24px] px-space-4 py-space-3 sm:px-space-6 sm:py-space-4">
              <p className="text-overline uppercase text-text-muted">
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

            {/* KEEP: key forces panel remount when subject changes — clears stale scores. */}
            <GradeCalculatorPanel
              key={useLive ? (liveSubjectId ?? "none") : (active.id ?? "seed")}
              subjectId={
                useLive ? liveSubjectId : (active.id ?? null)
              }
              live={Boolean(useLive && liveSubjectId)}
              subjectCode={active.code ?? ""}
              subjectTitle={active.title ?? ""}
            />
          </div>
        )}
      </AppShell>

      <MobileDrawer
        open={drawerOpen}
        subjectSelected={gateHasSubjects && Boolean(active)}
        activeId="grade-calculator"
        activeSubjectId={
          gateHasSubjects ? (active?.id ?? liveSubjectId) : null
        }
        subjectCode={gateHasSubjects ? active?.code : undefined}
        subjectTitle={gateHasSubjects ? active?.title : undefined}
        onClose={() => setDrawerOpen(false)}
        onNav={handleNav}
      />
    </>
  );
}

/** Grade Calculator page. */
export default function CalculatorPage() {
  return (
    <React.Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-bg-base text-text-muted">
          Loading grade calculator…
        </div>
      }
    >
      <CalculatorBody />
    </React.Suspense>
  );
}
