"use client";

// WHAT: Update an existing subject from a new syllabus PDF (patch-first).
// SCREEN: Overview “Update from PDF”; AppChrome event listener.
// HOW: Ingest → merge plan topics + replace outcomes + patch metadata;
//      course-code mismatch → confirm full replaceSubject then apply plan/outcomes.
// KEEP: Calculator scores stay device-local; replace shows score-copy summary.
// RISK: High — mutates subject structure.

/**
 * Syllabus re-sync modal — patch weeks/outcomes without archive when possible.
 */

import { useAuth } from "@clerk/nextjs";
import * as React from "react";

import { Backdrop } from "@/components/core/backdrop";
import { Banner } from "@/components/core/banner";
import { Button } from "@/components/core/button";
import { DropZone } from "@/components/core/drop-zone";
import { Modal } from "@/components/core/modal";
import { ApiClientError } from "@/lib/api/client";
import {
  enqueueIngest,
  extractIngestDraft,
  pollIngestJob,
  uploadSyllabusPdf,
  type IngestDraft,
} from "@/lib/api/ingest";
import {
  fetchSubjectDetail,
  patchSubject,
  replaceOutcomes,
  replacePlan,
  replaceSubject,
  type SubjectDetailDto,
} from "@/lib/api/subjects";
import { normalizeCourseCode } from "@/lib/domain/course-code";
import {
  mergePlanWeeksForResync,
  outcomesFromIngest,
} from "@/lib/domain/plan-resync-merge";
import {
  OPEN_SYLLABUS_RESYNC_EVENT,
  type OpenSyllabusResyncDetail,
} from "@/lib/events/app-events";

type Phase = "idle" | "processing" | "review" | "confirm-replace" | "saving";

async function applyDraftPatch(
  subjectId: string,
  live: SubjectDetailDto,
  draft: IngestDraft,
) {
  const merged = mergePlanWeeksForResync(live.planWeeks, draft.planWeeks ?? []);
  if (merged.length > 0) {
    await replacePlan(subjectId, merged);
  }
  if ((draft.outcomes ?? []).length > 0) {
    await replaceOutcomes(subjectId, outcomesFromIngest(draft.outcomes));
  }

  const patch: Parameters<typeof patchSubject>[1] = {};
  if (draft.title?.trim()) patch.title = draft.title.trim();
  if (draft.units != null && String(draft.units).trim()) {
    patch.units = draft.units;
  }
  if (draft.prerequisite != null) patch.prerequisite = draft.prerequisite;
  if (draft.effectivity != null) patch.effectivity = draft.effectivity;
  if (draft.gradingTemplate != null) patch.grading = draft.gradingTemplate;
  if (Object.keys(patch).length > 0) {
    await patchSubject(subjectId, patch);
  }
}

export type SyllabusResyncModalProps = {
  onDone?: (subjectId: string) => void;
};

/** Listens for OPEN_SYLLABUS_RESYNC_EVENT and runs patch/replace flow. */
export function SyllabusResyncModal({ onDone }: SyllabusResyncModalProps) {
  const { userId } = useAuth();
  const [subjectId, setSubjectId] = React.useState<string | null>(null);
  const [live, setLive] = React.useState<SubjectDetailDto | null>(null);
  const [phase, setPhase] = React.useState<Phase>("idle");
  const [fileName, setFileName] = React.useState<string | undefined>();
  const [file, setFile] = React.useState<File | null>(null);
  const [draft, setDraft] = React.useState<IngestDraft | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [scoreSummary, setScoreSummary] = React.useState<string | null>(null);

  const open = subjectId != null;

  React.useEffect(() => {
    function onOpen(ev: Event) {
      const detail = (ev as CustomEvent<OpenSyllabusResyncDetail>).detail;
      const id = detail?.subjectId?.trim();
      if (!id) return;
      setSubjectId(id);
      setLive(null);
      setPhase("idle");
      setFile(null);
      setFileName(undefined);
      setDraft(null);
      setError(null);
      setScoreSummary(null);
      void fetchSubjectDetail(id)
        .then((row) => setLive(row))
        .catch((err) =>
          setError(
            err instanceof ApiClientError
              ? err.message
              : "Could not load subject.",
          ),
        );
    }
    window.addEventListener(OPEN_SYLLABUS_RESYNC_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_SYLLABUS_RESYNC_EVENT, onOpen);
  }, []);

  function close() {
    setSubjectId(null);
    setLive(null);
    setPhase("idle");
    setFile(null);
    setFileName(undefined);
    setDraft(null);
    setError(null);
    setScoreSummary(null);
  }

  async function runIngest(selected: File) {
    if (!userId || !subjectId) {
      setError("Sign in required to re-sync a syllabus.");
      return;
    }
    setPhase("processing");
    setError(null);
    setScoreSummary(null);
    try {
      const { pathname } = await uploadSyllabusPdf(userId, selected);
      const job = await enqueueIngest(pathname);
      const done = await pollIngestJob(job.id);
      if (done.status === "FAILED") {
        throw new Error(done.errorCode ?? "Ingest failed.");
      }
      const next = extractIngestDraft(done.result);
      if (!next) throw new Error("No draft extracted from PDF.");
      setDraft(next);
      const liveCode = normalizeCourseCode(live?.courseCode ?? "");
      const draftCode = normalizeCourseCode(next.courseCode ?? "");
      if (draftCode && liveCode && draftCode !== liveCode) {
        setPhase("confirm-replace");
      } else {
        setPhase("review");
      }
    } catch (err) {
      setPhase("idle");
      setFile(null);
      setFileName(undefined);
      setError(
        err instanceof Error ? err.message : "Could not process syllabus PDF.",
      );
    }
  }

  async function applyPatch() {
    if (!subjectId || !live || !draft) return;
    setPhase("saving");
    setError(null);
    try {
      await applyDraftPatch(subjectId, live, draft);
      onDone?.(subjectId);
      close();
    } catch (err) {
      setPhase("review");
      setError(
        err instanceof ApiClientError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Update failed.",
      );
    }
  }

  async function applyReplace() {
    if (!subjectId || !draft) return;
    setPhase("saving");
    setError(null);
    try {
      const code = (draft.courseCode ?? live?.courseCode ?? "").trim();
      const title = (draft.title ?? live?.title ?? code).trim();
      const units = draft.units ?? live?.units ?? "3";
      if (!code) throw new Error("PDF is missing a course code.");
      const result = await replaceSubject(subjectId, {
        courseCode: code,
        title,
        units,
        prerequisite: draft.prerequisite ?? live?.prerequisite,
        effectivity: draft.effectivity ?? live?.effectivity,
      });
      const newId = result.subject.id;
      setScoreSummary(
        `${result.copied} assessment score(s) copied · ${result.skipped} not copied. Grade Calculator scores stay on this device.`,
      );
      await applyDraftPatch(newId, result.subject, draft);
      onDone?.(newId);
      close();
    } catch (err) {
      setPhase("confirm-replace");
      setError(
        err instanceof ApiClientError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Replace failed.",
      );
    }
  }

  if (!open) return null;

  return (
    <>
      <Backdrop onDismiss={close} className="z-[60]" />
      <div className="fixed inset-0 z-[61] flex items-center justify-center p-space-4">
        <Modal
          title="Update from PDF"
          description={
            live
              ? `${live.courseCode} · patch study weeks & outcomes when the code matches`
              : "Load subject…"
          }
          hasDescription
          onClose={close}
          /* WHAT: Fluid under Figma 640 modal cap. EDIT: --gs-modal-max in globals.css. RISK: Low */
          className="w-full max-w-[min(100%,var(--gs-modal-max))]"
          footer={
            phase === "review" ? (
              <>
                <Button variant="Secondary" size="md" onClick={close}>
                  Cancel
                </Button>
                <Button variant="Primary" size="md" onClick={() => void applyPatch()}>
                  Apply update
                </Button>
              </>
            ) : phase === "confirm-replace" ? (
              <>
                <Button
                  variant="Secondary"
                  size="md"
                  onClick={() => setPhase("review")}
                >
                  Patch without replace
                </Button>
                <Button
                  variant="Destructive"
                  size="md"
                  onClick={() => void applyReplace()}
                >
                  Replace subject
                </Button>
              </>
            ) : (
              <Button variant="Secondary" size="md" onClick={close}>
                Close
              </Button>
            )
          }
        >
          <div className="flex w-full flex-col gap-space-4 py-space-4">
            {error ? (
              <Banner
                variant="Error"
                message={error}
                hasAction={false}
                className="w-full"
              />
            ) : null}
            {scoreSummary ? (
              <Banner
                variant="Info"
                message={scoreSummary}
                hasAction={false}
                className="w-full"
              />
            ) : null}

            {phase === "idle" || phase === "processing" ? (
              <>
                <p className="text-body-sm text-text-secondary">
                  Upload a syllabus PDF to refresh plan topics and outcomes.
                  Matching course codes keep checklist progress and notes on
                  existing weeks.
                </p>
                <DropZone
                  state={
                    phase === "processing"
                      ? "Active"
                      : fileName
                        ? "Selected"
                        : "Idle"
                  }
                  fileName={fileName}
                  disabled={phase === "processing" || !live}
                  onFile={(next) => {
                    setFile(next);
                    setFileName(next.name);
                    void runIngest(next);
                  }}
                  onRemoveFile={() => {
                    setFile(null);
                    setFileName(undefined);
                  }}
                />
                {phase === "processing" ? (
                  <p className="text-caption text-text-muted">
                    Parsing syllabus…
                  </p>
                ) : null}
              </>
            ) : null}

            {phase === "review" && draft ? (
              <div className="flex flex-col gap-space-2 text-body-sm text-text-secondary">
                <p>
                  <span className="font-medium text-text-primary">Code:</span>{" "}
                  {draft.courseCode ?? live?.courseCode ?? "—"}
                </p>
                <p>
                  <span className="font-medium text-text-primary">Title:</span>{" "}
                  {draft.title ?? "—"}
                </p>
                <p>
                  Plan weeks in PDF: {draft.planWeeks?.length ?? 0} · Outcomes:{" "}
                  {draft.outcomes?.length ?? 0}
                </p>
                <p className="text-caption text-text-muted">
                  Existing week status and notes are preserved. Grade Calculator
                  scores are not uploaded to the server.
                </p>
              </div>
            ) : null}

            {phase === "confirm-replace" && draft ? (
              <Banner
                variant="Warning"
                message={`PDF course code (${draft.courseCode ?? "—"}) differs from ${live?.courseCode ?? "—"}. Replace archives the current subject and copies matching assessment scores. Or patch weeks/outcomes on the current subject without renaming.`}
                hasAction={false}
                className="w-full"
              />
            ) : null}

            {phase === "saving" ? (
              <p className="text-body-sm text-text-muted">Saving…</p>
            ) : null}
          </div>
        </Modal>
      </div>
    </>
  );
}
