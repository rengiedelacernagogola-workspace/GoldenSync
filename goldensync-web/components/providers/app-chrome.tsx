"use client";

// WHAT: App-wide overlays — command search, Add Subject, syllabus re-sync.
// SCREEN: Mounted once under (app) layout with LiveDataProvider.
// HOW: Window events open modals; dashboard no longer owns Add Subject alone.
// RISK: Medium — global modal ownership.

/**
 * App chrome overlays for the authenticated segment.
 */

import { useRouter } from "next/navigation";
import * as React from "react";

import { AddSubjectModal } from "@/components/features/add-subject/add-subject-modal";
import { AppCommandPalette } from "@/components/features/search/app-command-palette";
import { SyllabusResyncModal } from "@/components/features/syllabus/syllabus-resync-modal";
import { getActiveSemester, useLiveData } from "@/hooks/use-live-data";
import { ensurePlanSkeleton } from "@/lib/api/subjects";
import { OPEN_ADD_SUBJECT_EVENT } from "@/lib/events/app-events";

export function AppChrome({ children }: { children: React.ReactNode }) {
  const live = useLiveData();
  const router = useRouter();
  const [addOpen, setAddOpen] = React.useState(false);
  const activeSemester = getActiveSemester(live);

  React.useEffect(() => {
    function onOpenAdd() {
      if (live.isActiveSemesterPast) return;
      setAddOpen(true);
    }
    window.addEventListener(OPEN_ADD_SUBJECT_EVENT, onOpenAdd);
    return () => window.removeEventListener(OPEN_ADD_SUBJECT_EVENT, onOpenAdd);
  }, [live.isActiveSemesterPast]);

  return (
    <>
      {children}
      <AppCommandPalette
        activeSubjectId={live.subjects[0]?.id ?? null}
      />
      <AddSubjectModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        semesterId={activeSemester?.id ?? null}
        onCreated={(subjectId) => {
          live.refresh();
          /* Keep modal open for “add another”; ensure blank weeks when plan empty. */
          if (!subjectId) return;
          void ensurePlanSkeleton(subjectId).catch(() => {
            /* idempotent when weeks already exist from PDF create */
          });
        }}
      />
      <SyllabusResyncModal
        onDone={(id) => {
          live.refresh();
          router.push(`/subjects/${id}/overview`);
        }}
      />
    </>
  );
}
