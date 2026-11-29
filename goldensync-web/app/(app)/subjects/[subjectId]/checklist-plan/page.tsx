"use client";

// WHAT: Checklist Plan — edit weekly plan + progress + personal checklist in one place.
// SCREEN: /subjects/[subjectId]/checklist-plan · sidebar "Checklist Plan".
// HOW: EditablePlanTable for weeks; ProgressBar from Done status; ManualChecklistCard.
// KEEP: PlanWeek/Checklist APIs unchanged — UI merge only.

/**
 * Checklist Plan — merged Learning Plan + Checklist.
 * FLOW: generate weeks → edit topics/status → track Done % → personal checklist.
 */

import { useParams, useRouter, useSearchParams } from "next/navigation";
import * as React from "react";

import {
  AppShell,
  MobileDrawer,
  ProgressBar,
  Table,
  WeekRow,
  WeekTableHeader,
  type SidebarActiveId,
} from "@/components/core";
import { ChecklistEmptyPanel } from "@/components/features/checklist/checklist-empty-panel";
import { ManualChecklistCard } from "@/components/features/checklist/manual-checklist-card";
import { EmptyModulePanel } from "@/components/features/modules/empty-module-panel";
import {
  EditablePlanTable,
  type PlanDraftRow,
} from "@/components/features/plan/editable-plan-table";
import {
  AccountContentEmpty,
  isAccountContentBlocked,
} from "@/components/features/subjects/account-content-empty";
import { ITE14_WEEKS } from "@/data/seed";
import { useAccountContentGate } from "@/hooks/use-account-content-gate";
import { useLiveSubject } from "@/hooks/use-live-subject";
import { pathForNav } from "@/lib/nav";

// WHAT: Maps API planWeeks into editable row shape for EditablePlanTable.
function draftFromLive(
  plan: Array<{
    id: string;
    weekNumber: number;
    position?: number;
    topic: string | null;
    outcome: string | null;
    activities: string | null;
    status: PlanDraftRow["status"];
  }>,
): PlanDraftRow[] {
  return [...plan]
    .sort(
      (a, b) =>
        a.weekNumber - b.weekNumber ||
        (a.position ?? 0) - (b.position ?? 0),
    )
    .map((w) => ({
      key: w.id,
      weekNumber: w.weekNumber,
      topic: w.topic ?? "",
      outcome: w.outcome ?? "",
      activities: w.activities ?? "",
      status: w.status ?? "Not started",
    }));
}

function ChecklistPlanBody() {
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

  const liveWeeks = subject.detail?.planWeeks ?? [];
  const draftRows = React.useMemo(
    () => draftFromLive(liveWeeks),
    [liveWeeks],
  );

  const doneCount = liveWeeks.filter((w) => w.status === "Done").length;
  const totalWeeks = liveWeeks.length;
  const progress =
    totalWeeks === 0 ? 0 : Math.round((doneCount / totalWeeks) * 100);

  function handleNav(id: SidebarActiveId) {
    const path = pathForNav(id, subjectSelected ? subject.id : undefined);
    if (path) router.push(path);
  }

  return (
    <>
      <AppShell
        sidebarVariant={collapsed ? "Collapsed" : "Expanded"}
        subjectSelected={subjectSelected}
        activeId="checklist-plan"
        activeSubjectId={subjectSelected ? subject.id : null}
        subjectCode={subjectSelected ? subject.code : undefined}
        subjectTitle={subjectSelected ? subject.title : undefined}
        onToggleCollapse={() => setCollapsed((c) => !c)}
        onNav={handleNav}
        topBar={{
          title: "Checklist Plan",
          semesterLabel: subjectSelected ? subject.semesterLabel : "",
          hideAddSubject: true,
          hideSemester: true,
          onMenuClick: () => setDrawerOpen(true),
        }}
      >
        {gate === "loading" ? (
          <p className="text-body-sm text-text-muted">Loading…</p>
        ) : blocked ? (
          <AccountContentEmpty kind={gate} />
        ) : (
          <div className="gs-fade-up flex w-full flex-col gap-space-6">
            <p className="text-overline uppercase text-text-muted">
              {subject.code} · {subject.semesterLabel}
              {subject.live ? " · Live" : ""}
            </p>
            {isEmpty ? (
              <EmptyModulePanel subjectId={subject.id} />
            ) : !subject.ready ? (
              <p className="text-body-sm text-text-muted">
                Loading checklist plan…
              </p>
            ) : subject.live ? (
              liveWeeks.length === 0 ? (
                <>
                  {subject.semesterPast ? (
                    <p className="text-body-sm text-text-muted">
                      Past semester — no study weeks to show (view only).
                    </p>
                  ) : (
                    <ChecklistEmptyPanel
                      subjectId={subject.id}
                      onGenerated={() => subject.refresh()}
                    />
                  )}
                  <ManualChecklistCard
                    subjectId={subject.id}
                    subjectCode={subject.code}
                    readOnly={subject.semesterPast}
                  />
                </>
              ) : (
                <>
                  <div className="flex w-full flex-col gap-space-2">
                    <p className="font-mono text-[11px] font-medium tracking-tight text-text-secondary">
                      {doneCount} of {totalWeeks || "—"} weeks done
                    </p>
                    <ProgressBar
                      value={progress}
                      size={4}
                      className="w-full"
                    />
                    <p className="text-[11px] tracking-tight text-text-muted">
                      Set week status to Done to track progress. Status does not
                      change your grades.
                    </p>
                  </div>
                  <EditablePlanTable
                    subjectId={subject.id}
                    initialRows={draftRows}
                    readOnly={subject.semesterPast}
                    onSaved={() => subject.refresh()}
                  />
                  <ManualChecklistCard
                    subjectId={subject.id}
                    subjectCode={subject.code}
                    readOnly={subject.semesterPast}
                  />
                </>
              )
            ) : (
              <>
                <div className="flex w-full flex-col gap-space-2">
                  <p className="font-mono text-[11px] font-medium tracking-tight text-text-secondary">
                    {
                      ITE14_WEEKS.filter((w) => w.status === "Done").length
                    }{" "}
                    of {ITE14_WEEKS.length} weeks done
                  </p>
                  <ProgressBar
                    value={Math.round(
                      (ITE14_WEEKS.filter((w) => w.status === "Done").length /
                        ITE14_WEEKS.length) *
                        100,
                    )}
                    size={4}
                    className="w-full"
                  />
                </div>
                <div className="w-full overflow-x-auto">
                  <Table header={<WeekTableHeader showDone={false} />}>
                    {ITE14_WEEKS.map((w) => (
                      <WeekRow
                        key={w.week}
                        week={w.week}
                        topic={w.topic}
                        outcome={w.outcome}
                        activities={w.activities}
                        status={w.status}
                        showDone={false}
                      />
                    ))}
                  </Table>
                </div>
              </>
            )}
          </div>
        )}
      </AppShell>
      <MobileDrawer
        open={drawerOpen}
        subjectSelected={subjectSelected}
        activeId="checklist-plan"
        activeSubjectId={subjectSelected ? subject.id : null}
        subjectCode={subjectSelected ? subject.code : undefined}
        subjectTitle={subjectSelected ? subject.title : undefined}
        onClose={() => setDrawerOpen(false)}
        onNav={handleNav}
      />
    </>
  );
}

export default function ChecklistPlanPage() {
  return (
    <React.Suspense
      fallback={
        <div className="bg-ambient flex min-h-screen items-center justify-center bg-bg-base text-body-sm text-text-muted">
          Loading checklist plan…
        </div>
      }
    >
      <ChecklistPlanBody />
    </React.Suspense>
  );
}
