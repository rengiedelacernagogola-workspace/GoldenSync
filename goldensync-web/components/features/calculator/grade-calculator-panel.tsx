"use client";

// WHAT: Full live grade calculator — load template, edit scores, see results.
// SCREEN: Subject → Scores / Grade Calculator tab (live or demo with `live` flag).
// HOW: Fetches grading → merge server calculatorScores (cache fallback) → snapshot.
// EDIT: Live Save Scores patches Subject.grading.calculatorScores; demo stays localStorage.
// RISK: Demo path uses DEFAULT_GRADING_TEMPLATE + storage id "seed" when no subjectId.

/**
 * Live Grade Calculator — CO score cards + summary + passing dashboard.
 * FLOW: load template → Edit CO → fill activities in order → Save settles & unlocks next.
 */

import * as React from "react";

import { toast } from "@/components/ui/toast";

import { CoPassingDashboard } from "@/components/features/calculator/co-passing-dashboard";
import { CoScoreCard } from "@/components/features/calculator/co-score-card";
import { GradeSummaryPanel } from "@/components/features/calculator/grade-summary-panel";
import { SemesterEstimatedFinalBar } from "@/components/features/calculator/semester-estimated-final-bar";
import { TargetGradePanel } from "@/components/features/calculator/target-grade-panel";
import { PageLoader } from "@/components/ui/peg-top-loader";
import {
  usePatchSubjectGrading,
  useSubjectDetail,
} from "@/hooks/use-subject-detail";
import { postActivity } from "@/lib/api/activity";
import { ApiClientError } from "@/lib/api/client";
import { ensureSubjectGradingTemplate } from "@/lib/api/subjects";
import {
  mergeCalculatorScoresIntoGrading,
  mergeScoresOntoTemplate,
  resolveCalculatorScores,
  saveCalculatorScores,
  templateTaskIds,
} from "@/lib/domain/calculator-scores-storage";
import {
  computeCalculatorSnapshot,
  defaultMaxScores,
  emptyYourScores,
  isAcceptableYourScoreInput,
} from "@/lib/domain/co-grade-calculator";
import {
  cloneGradingTemplate,
  DEFAULT_GRADING_TEMPLATE,
  serializeGradingTemplate,
  tryParseGradingTemplate,
  type GradingTemplateDoc,
} from "@/lib/domain/grading-template";

export type GradeCalculatorPanelProps = {
  subjectId: string | null;
  live: boolean;
  subjectCode?: string;
  subjectTitle?: string;
};

// HOW: Local score bucket key — real subject id or fallback "seed" for demo.
function storageSubjectId(subjectId: string | null): string {
  if (subjectId?.trim()) return subjectId.trim();
  return "seed";
}

/** Keep in-progress edits when server/query hydrates after another CO save. */
function preserveDirtyYourScores(
  prevYour: Record<string, string>,
  prevSavedYour: Record<string, string>,
  serverYour: Record<string, string>,
): Record<string, string> {
  const next = { ...serverYour };
  for (const id of Object.keys(prevYour)) {
    if ((prevYour[id] ?? "") !== (prevSavedYour[id] ?? "")) {
      next[id] = prevYour[id] ?? "";
    }
  }
  return next;
}

function preserveDirtyMaxScores(
  prevMax: Record<string, string>,
  prevSavedMax: Record<string, string>,
  serverMax: Record<string, string>,
): Record<string, string> {
  const next = { ...serverMax };
  for (const id of Object.keys(prevMax)) {
    if ((prevMax[id] ?? "") !== (prevSavedMax[id] ?? "")) {
      next[id] = prevMax[id] ?? "";
    }
  }
  return next;
}

function applyTemplateScores(
  next: GradingTemplateDoc,
  storageId: string,
  gradingRaw?: unknown,
): {
  yourScores: Record<string, string>;
  maxScores: Record<string, string>;
} {
  const empty = emptyYourScores(next);
  const defaults = defaultMaxScores(next);
  const saved = resolveCalculatorScores(storageId, gradingRaw);
  return mergeScoresOntoTemplate(
    templateTaskIds(next),
    empty,
    defaults,
    saved,
  );
}

/** Full Scores / Grade Calculator view. */
export function GradeCalculatorPanel({
  subjectId,
  live,
  subjectCode = "",
  subjectTitle = "",
}: GradeCalculatorPanelProps) {
  const [template, setTemplate] = React.useState<GradingTemplateDoc | null>(
    () => (live ? null : cloneGradingTemplate(DEFAULT_GRADING_TEMPLATE)),
  );
  const [yourScores, setYourScores] = React.useState(() =>
    live
      ? {}
      : applyTemplateScores(
          cloneGradingTemplate(DEFAULT_GRADING_TEMPLATE),
          "seed",
        ).yourScores,
  );
  const [maxScores, setMaxScores] = React.useState(() =>
    live
      ? {}
      : applyTemplateScores(
          cloneGradingTemplate(DEFAULT_GRADING_TEMPLATE),
          "seed",
        ).maxScores,
  );
  const [error, setError] = React.useState<string | null>(null);
  /** Latest Subject.grading JSON so Save can merge calculatorScores. */
  const [gradingRaw, setGradingRaw] = React.useState<unknown>(null);
  /** Which CO card is currently saving (disables that card’s icons). */
  const [busyGroupId, setBusyGroupId] = React.useState<string | null>(null);
  /**
   * Last saved scores — sequential unlock inside each CO uses these
   * (activity N opens only after activity N-1 was saved with a score).
   */
  const [savedYourScores, setSavedYourScores] = React.useState<
    Record<string, string>
  >({});
  const [savedMaxScores, setSavedMaxScores] = React.useState<
    Record<string, string>
  >({});

  const detailQuery = useSubjectDetail(subjectId, live && Boolean(subjectId));
  const patchGrading = usePatchSubjectGrading(subjectId);
  const loading = live && Boolean(subjectId) && detailQuery.isLoading;
  const yourScoresRef = React.useRef(yourScores);
  const maxScoresRef = React.useRef(maxScores);
  const savedYourScoresRef = React.useRef(savedYourScores);
  const savedMaxScoresRef = React.useRef(savedMaxScores);

  React.useEffect(() => {
    yourScoresRef.current = yourScores;
    maxScoresRef.current = maxScores;
    savedYourScoresRef.current = savedYourScores;
    savedMaxScoresRef.current = savedMaxScores;
  }, [yourScores, maxScores, savedYourScores, savedMaxScores]);

  React.useEffect(() => {
    const storageId = storageSubjectId(subjectId);

    if (!live || !subjectId) {
      const defaults = cloneGradingTemplate(DEFAULT_GRADING_TEMPLATE);
      const handle = window.setTimeout(() => {
        setTemplate(defaults);
        const merged = applyTemplateScores(defaults, storageId);
        setYourScores(merged.yourScores);
        setMaxScores(merged.maxScores);
        setSavedYourScores(merged.yourScores);
        setSavedMaxScores(merged.maxScores);
        setError(null);
      }, 0);
      return () => window.clearTimeout(handle);
    }

    if (detailQuery.isError) {
      setError(
        detailQuery.error instanceof ApiClientError
          ? detailQuery.error.message
          : "Could not load grading structure.",
      );
      setTemplate(null);
      setYourScores({});
      setMaxScores({});
      setSavedYourScores({});
      setSavedMaxScores({});
      return;
    }

    if (!detailQuery.data) return;

    let cancelled = false;
    const detail = detailQuery.data;
    const handle = window.setTimeout(() => {
      void (async () => {
        try {
          setGradingRaw(detail.grading);
          const parsed = tryParseGradingTemplate(detail.grading);
          const next =
            parsed ??
            (await ensureSubjectGradingTemplate(subjectId, detail.grading));
          if (cancelled) return;
          setTemplate(next);
          const merged = applyTemplateScores(next, storageId, detail.grading);
          setYourScores(
            preserveDirtyYourScores(
              yourScoresRef.current,
              savedYourScoresRef.current,
              merged.yourScores,
            ),
          );
          setMaxScores(
            preserveDirtyMaxScores(
              maxScoresRef.current,
              savedMaxScoresRef.current,
              merged.maxScores,
            ),
          );
          setSavedYourScores(merged.yourScores);
          setSavedMaxScores(merged.maxScores);
          setError(null);
        } catch (err) {
          if (cancelled) return;
          setError(
            err instanceof ApiClientError
              ? err.message
              : "Could not load grading structure.",
          );
          setTemplate(null);
          setYourScores({});
          setMaxScores({});
          setSavedYourScores({});
          setSavedMaxScores({});
        }
      })();
    }, 0);

    return () => {
      cancelled = true;
      window.clearTimeout(handle);
    };
  }, [live, subjectId, detailQuery.data, detailQuery.isError, detailQuery.error]);

  // WHAT: Recompute all CO cards + summary whenever scores or template change.
  const snapshot = React.useMemo(
    () =>
      template
        ? computeCalculatorSnapshot(template, { yourScores, maxScores })
        : null,
    [template, yourScores, maxScores],
  );

  /**
   * WHAT: Build stored score maps with only the given CO task ids updated.
   * HOW: Start from last saved payload so other COs stay untouched.
   */
  function mergeCoIntoStoredScores(
    taskIds: string[],
    maps: {
      yourScores: Record<string, string>;
      maxScores: Record<string, string>;
    },
  ): {
    yourScores: Record<string, string>;
    maxScores: Record<string, string>;
  } {
    const storageId = storageSubjectId(subjectId);
    const existing =
      resolveCalculatorScores(storageId, gradingRaw) ?? {
        yourScores: {},
        maxScores: {},
        savedAt: new Date().toISOString(),
      };
    const nextYour = { ...existing.yourScores };
    const nextMax = { ...existing.maxScores };
    for (const id of taskIds) {
      nextYour[id] = maps.yourScores[id] ?? "";
      nextMax[id] = maps.maxScores[id] ?? "100";
    }
    return { yourScores: nextYour, maxScores: nextMax };
  }

  /** Leave edit without saving — restore this CO’s fields from last saved. */
  function cancelEditCoScores(taskIds: string[]) {
    setYourScores((prev) => {
      const next = { ...prev };
      for (const id of taskIds) next[id] = savedYourScores[id] ?? "";
      return next;
    });
    setMaxScores((prev) => {
      const next = { ...prev };
      for (const id of taskIds) next[id] = savedMaxScores[id] ?? "100";
      return next;
    });
  }

  /** Mark this CO’s current scores as settled (unlocks the next activity). */
  function markCoScoresSaved(taskIds: string[]) {
    setSavedYourScores((prev) => {
      const next = { ...prev };
      for (const id of taskIds) next[id] = yourScores[id] ?? "";
      return next;
    });
    setSavedMaxScores((prev) => {
      const next = { ...prev };
      for (const id of taskIds) next[id] = maxScores[id] ?? "100";
      return next;
    });
  }

  /** Save current scores for one CO only; other COs keep their last saved values. */
  async function saveCoScores(co: {
    groupId: string;
    code: string;
    taskIds: string[];
  }) {
    if (!template || busyGroupId) return;
    const { taskIds, code, groupId } = co;
    const merged = mergeCoIntoStoredScores(taskIds, { yourScores, maxScores });
    const storageId = storageSubjectId(subjectId);
    saveCalculatorScores(storageId, merged);

    if (!live || !subjectId) {
      markCoScoresSaved(taskIds);
      toast.add({
        title: `${code} saved`,
        description: `Scores for ${code} are saved. The next activity unlocks when the previous one has a saved score.`,
        type: "success",
      });
      return;
    }

    setBusyGroupId(groupId);
    try {
      const base =
        gradingRaw != null &&
        typeof gradingRaw === "object" &&
        !Array.isArray(gradingRaw)
          ? gradingRaw
          : serializeGradingTemplate(template);
      const nextGrading = mergeCalculatorScoresIntoGrading(base, merged);
      await patchGrading.mutateAsync(nextGrading);
      setGradingRaw(nextGrading);
      markCoScoresSaved(taskIds);
      toast.add({
        title: `${code} saved`,
        description: `Scores for ${code} are saved. The next activity unlocks when the previous one has a saved score.`,
        type: "success",
      });
      void postActivity({
        kind: "system",
        title: "Grade calculator used",
        detail: `${code} scores saved`,
        entity: "Subject",
        entityId: subjectId,
      }).catch(() => {});
    } catch (err) {
      toast.add({
        title: `Could not save ${code}`,
        description:
          err instanceof ApiClientError
            ? err.message
            : "Check your connection and try again.",
        type: "error",
      });
      throw err;
    } finally {
      setBusyGroupId(null);
    }
  }

  return (
    <div className="flex w-full min-w-0 flex-col gap-space-6 print:gap-space-4">
      {/* WHAT: Centered glass capsule header; phone keeps tagline on one line. RISK: Low */}
      <div className="gs-glass w-full max-w-full overflow-hidden rounded-full px-3 py-2.5 sm:px-space-6 sm:py-space-3">
        <div className="flex w-full min-w-0 flex-col items-center gap-1 text-center">
          <p className="w-full text-center text-body-sm font-semibold text-text-primary">
            Grade Calculator
          </p>
          <p className="w-full whitespace-nowrap text-center text-[9px] font-medium leading-none tracking-wide text-text-muted sm:text-caption sm:leading-snug sm:tracking-normal">
            {template
              ? "Record Score ~ Calculate Grade ~ Passed Subjects"
              : "Save a Grading System template first to run the calculator"}
          </p>
        </div>
      </div>

      {error ? (
        <p className="text-caption text-status-error" role="alert">
          {error}
        </p>
      ) : null}

      {loading ? (
        <PageLoader label="Loading calculator…" className="min-h-[12rem]" />
      ) : !template || !snapshot ? (
        <p className="text-body-sm text-text-muted">
          No grading template on this subject yet. Open the Grading System tab
          and use the default template, or Sync a syllabus that includes grading.
        </p>
      ) : (
        <>
          <TargetGradePanel
            template={template}
            yourScores={yourScores}
            maxScores={maxScores}
            snapshot={snapshot}
          />

          {snapshot.cos.map((co) => {
            const taskIds = co.tasks.map((t) => t.taskId);
            return (
              <CoScoreCard
                key={co.groupId}
                result={co}
                yourScores={yourScores}
                maxScores={maxScores}
                savedYourScores={savedYourScores}
                onYourScoreChange={(taskId, value) => {
                  const maxRaw = maxScores[taskId] ?? "100";
                  const maxN = Number(maxRaw);
                  if (
                    !isAcceptableYourScoreInput(
                      value,
                      Number.isFinite(maxN) ? maxN : 100,
                    )
                  ) {
                    return;
                  }
                  setYourScores((prev) => ({ ...prev, [taskId]: value }));
                }}
                onMaxScoreChange={(taskId, value) =>
                  setMaxScores((prev) => ({ ...prev, [taskId]: value }))
                }
                onCancelEditCo={() => cancelEditCoScores(taskIds)}
                onSaveCo={() =>
                  saveCoScores({
                    groupId: co.groupId,
                    code: co.code,
                    taskIds,
                  })
                }
                actionsDisabled={busyGroupId === co.groupId}
                saveDisabled={
                  busyGroupId != null && busyGroupId !== co.groupId
                }
              />
            );
          })}

          <GradeSummaryPanel snapshot={snapshot} />
          <CoPassingDashboard snapshot={snapshot} />
          <SemesterEstimatedFinalBar
            snapshot={snapshot}
            subjectCode={subjectCode}
            subjectTitle={subjectTitle}
          />
        </>
      )}
    </div>
  );
}
