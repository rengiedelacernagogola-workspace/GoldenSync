"use client";

// WHAT: Chained empty CTAs — create semester → add subject → generate weeks.
// SCREEN: Dashboard / AccountContentEmpty when account has no data.
// HOW: Reuses openSemesterCreateDialog + openAddSubjectModal + ensurePlanSkeleton.
// RISK: Low.

/**
 * Setup empty wizard — progressive empty-state CTAs.
 */

import { BookOpen } from "lucide-react";
import { useRouter } from "next/navigation";
import * as React from "react";

import { EmptyState } from "@/components/core/empty-state";
import { openSemesterCreateDialog } from "@/components/features/semester/semester-switcher";
import { useLiveData } from "@/hooks/use-live-data";
import { ensurePlanSkeleton } from "@/lib/api/subjects";
import { openAddSubjectModal } from "@/lib/events/app-events";
import { pathForNav } from "@/lib/nav";

export type SetupEmptyWizardProps = {
  /** Which step to emphasize from gate. */
  step: "semester" | "subject" | "plan";
  /** Subject id when prompting study-week generation. */
  subjectId?: string | null;
  className?: string;
};

/** Progressive empty CTAs for first-run setup. */
export function SetupEmptyWizard({
  step,
  subjectId = null,
  className,
}: SetupEmptyWizardProps) {
  const live = useLiveData();
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);

  if (step === "semester") {
    return (
      <EmptyState
        className={className}
        icon={<BookOpen />}
        title="Create your first semester"
        body="Start with a semester window, then add subjects and generate study weeks."
        actionLabel="1 · New semester"
        onAction={() => openSemesterCreateDialog()}
      />
    );
  }

  if (step === "subject") {
    return (
      <EmptyState
        className={className}
        icon={<BookOpen />}
        title="Add your first subject"
        body={
          live.isActiveSemesterPast
            ? "This past semester is view-only."
            : "Sync a syllabus PDF or enter the subject manually. Study weeks can be generated next."
        }
        hasAction={!live.isActiveSemesterPast}
        actionLabel="2 · Add Subject"
        onAction={() => openAddSubjectModal()}
      />
    );
  }

  return (
    <EmptyState
      className={className}
      icon={<BookOpen />}
      title="Generate study weeks"
      body="Build a blank week skeleton from the semester dates, then fill topics in Checklist Plan."
      actionLabel={busy ? "Generating…" : "3 · Generate study weeks"}
      hasAction={Boolean(subjectId) && !busy}
      onAction={() => {
        if (!subjectId) return;
        setBusy(true);
        void (async () => {
          try {
            await ensurePlanSkeleton(subjectId);
            const path = pathForNav("checklist-plan", subjectId);
            if (path) router.push(path);
          } finally {
            setBusy(false);
          }
        })();
      }}
    />
  );
}
