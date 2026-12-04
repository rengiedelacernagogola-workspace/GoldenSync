"use client";

// WHAT: Syllabus outcomes editor (PEO, PO, CO, policies text).
// SCREEN: /subjects/[subjectId]/outcomes · OutcomesSyllabusPanel is the main body.
// HOW: Same shell pattern as other subject routes; ?empty=1 for empty module demo.

/**
 * Outcomes — syllabus Part II (Vision/Mission/GA/IOs/PEO/PO/CO).
 * FLOW: Sidebar Outcomes → edit syllabus → Save.
 */

import { useParams, useRouter, useSearchParams } from "next/navigation";
import * as React from "react";

import {
  AppShell,
  MobileDrawer,
  PageLoader,
  type SidebarActiveId,
} from "@/components/core";
import { EmptyModulePanel } from "@/components/features/modules/empty-module-panel";
import { OutcomesSyllabusPanel } from "@/components/features/outcomes/outcomes-syllabus-panel";
import {
  AccountContentEmpty,
  isAccountContentBlocked,
} from "@/components/features/subjects/account-content-empty";
import { useAccountContentGate } from "@/hooks/use-account-content-gate";
import { useLiveSubject } from "@/hooks/use-live-subject";
import { pushActivity, type ActivityKind } from "@/lib/activity/activity-log";
import { pathForNav } from "@/lib/nav";

// WHAT: Page body — wires live subject data into OutcomesSyllabusPanel.
function Body() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const subjectId = String(params.subjectId ?? "ite-14");
  const { gate, subjectSelected } = useAccountContentGate();
  const subject = useLiveSubject(subjectId);
  const blocked = isAccountContentBlocked(gate);
  const isEmpty = searchParams.get("empty") === "1";
  const [collapsed, setCollapsed] = React.useState(false);
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const [activityTick, setActivityTick] = React.useState(0);

  // HOW: recordActivity refreshes notification bell via activityTick in topBar.
  const recordActivity = React.useCallback(
    (entry: { kind: ActivityKind; title: string; detail: string }) => {
      void pushActivity({
        ...entry,
        entity: "Subject",
        entityId: subject.id,
      }).then(() => setActivityTick((n) => n + 1));
    },
    [subject.id],
  );

  function handleNav(id: SidebarActiveId) {
    const path = pathForNav(id, subjectSelected ? subject.id : undefined);
    if (path) router.push(path);
  }

  return (
    <>
      <AppShell
        sidebarVariant={collapsed ? "Collapsed" : "Expanded"}
        subjectSelected={subjectSelected}
        activeId="outcomes"
        activeSubjectId={subjectSelected ? subject.id : null}
        subjectCode={subjectSelected ? subject.code : undefined}
        subjectTitle={subjectSelected ? subject.title : undefined}
        onToggleCollapse={() => setCollapsed((c) => !c)}
        onNav={handleNav}
        topBar={{
          title: "Outcomes",
          semesterLabel: subjectSelected ? subject.semesterLabel : "",
          hideAddSubject: true,
          hideSemester: true,
          onMenuClick: () => setDrawerOpen(true),
          notificationsRefreshKey: activityTick,
        }}
      >
        {gate === "loading" || (!blocked && !isEmpty && !subject.ready) ? (
          <div className="flex min-h-[55dvh] w-full flex-1 items-center justify-center">
            <PageLoader label="Loading outcomes…" />
          </div>
        ) : blocked ? (
          <AccountContentEmpty kind={gate} />
        ) : (
          <div className="gs-fade-up flex w-full flex-col gap-space-6">
            {/* WHAT: Floating tinted glass context strip for Outcomes page. RISK: Low */}
            <div className="gs-glass rounded-[24px] px-space-4 py-space-3 sm:px-space-6 sm:py-space-4">
              <p className="text-overline uppercase text-text-muted">
                {subject.code} · {subject.semesterLabel}
                {subject.live ? " · Live" : ""}
              </p>
            </div>
            {isEmpty ? (
              <EmptyModulePanel subjectId={subject.id} />
            ) : (
              <OutcomesSyllabusPanel
                subjectId={subject.id}
                live={subject.live}
                policies={subject.detail?.policies}
                outcomes={subject.detail?.outcomes ?? []}
                onSaved={() => subject.refresh()}
                onActivity={recordActivity}
              />
            )}
          </div>
        )}
      </AppShell>
      <MobileDrawer
        open={drawerOpen}
        subjectSelected={subjectSelected}
        activeId="outcomes"
        activeSubjectId={subjectSelected ? subject.id : null}
        subjectCode={subjectSelected ? subject.code : undefined}
        subjectTitle={subjectSelected ? subject.title : undefined}
        onClose={() => setDrawerOpen(false)}
        onNav={handleNav}
      />
    </>
  );
}

// WHAT: Route entry for Outcomes — wraps Body in Suspense for useSearchParams.
export default function OutcomesPage() {
  return (
    <React.Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-bg-base text-text-muted">
          Loading…
        </div>
      }
    >
      <Body />
    </React.Suspense>
  );
}
