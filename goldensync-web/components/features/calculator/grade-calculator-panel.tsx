"use client";

// WHAT: Full live grade calculator — load template, edit scores, see results.
// SCREEN: Subject → Scores / Grade Calculator tab (live or demo with `live` flag).
// HOW: Fetches grading → merge server calculatorScores (cache fallback) → snapshot.
// EDIT: Live Save Scores patches Subject.grading.calculatorScores; demo stays localStorage.
// RISK: Demo path uses DEFAULT_GRADING_TEMPLATE + storage id "seed" when no subjectId.

/**
 * Live Grade Calculator — CO score cards + summary + passing dashboard.
 * FLOW: load/ensure grading template → hydrate server/cache scores → Save / Reset.
 */

import { RotateCcw, Save } from "lucide-react";
import * as React from "react";

import { toast } from "@/components/ui/toast";

import { Button } from "@/components/core";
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
  clearCalculatorScores,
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
  const [saveLabel, setSaveLabel] = React.useState("Save Scores");
  /** Latest Subject.grading JSON so Save/Reset can merge calculatorScores. */
  const [gradingRaw, setGradingRaw] = React.useState<unknown>(null);
  const saveResetTimer = React.useRef<number | null>(null);

  const detailQuery = useSubjectDetail(subjectId, live && Boolean(subjectId));
  const patchGrading = usePatchSubjectGrading(subjectId);
  const saving = patchGrading.isPending;
  const loading = live && Boolean(subjectId) && detailQuery.isLoading;

  React.useEffect(() => {
    return () => {
      if (saveResetTimer.current != null) {
        window.clearTimeout(saveResetTimer.current);
      }
    };
  }, []);

  React.useEffect(() => {
    const storageId = storageSubjectId(subjectId);

    if (!live || !subjectId) {
      const defaults = cloneGradingTemplate(DEFAULT_GRADING_TEMPLATE);
      const handle = window.setTimeout(() => {
        setTemplate(defaults);
        const merged = applyTemplateScores(defaults, storageId);
        setYourScores(merged.yourScores);
        setMaxScores(merged.maxScores);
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
          setYourScores(merged.yourScores);
          setMaxScores(merged.maxScores);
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

  function resetAll() {
    if (!template || saving) return;
    const storageId = storageSubjectId(subjectId);
    clearCalculatorScores(storageId);
    setYourScores(emptyYourScores(template));
    setMaxScores(defaultMaxScores(template));
    setSaveLabel("Save Scores");

    if (live && subjectId) {
      void (async () => {
        try {
          const base =
            gradingRaw != null &&
            typeof gradingRaw === "object" &&
            !Array.isArray(gradingRaw)
              ? gradingRaw
              : serializeGradingTemplate(template);
          const nextGrading = mergeCalculatorScoresIntoGrading(base, null);
          await patchGrading.mutateAsync(nextGrading);
          setGradingRaw(nextGrading);
          toast.add({
            title: "Scores reset",
            description: "Calculator scores were cleared in your account.",
            type: "info",
          });
        } catch (err) {
          toast.add({
            title: "Could not reset scores",
            description:
              err instanceof ApiClientError
                ? err.message
                : "Try again when you are online.",
            type: "error",
          });
        }
      })();
      return;
    }

    toast.add({
      title: "Scores reset",
      description: "All calculator scores on this device were cleared.",
      type: "info",
    });
  }

  function handleSaveScores() {
    if (!template || saving) return;
    const storageId = storageSubjectId(subjectId);
    // Cache locally so dashboard/offline still see last save immediately.
    saveCalculatorScores(storageId, { yourScores, maxScores });

    if (!live || !subjectId) {
      setSaveLabel("Saved");
      toast.add({
        title: "Scores saved",
        description: "Demo scores are saved on this device only.",
        type: "success",
      });
      if (saveResetTimer.current != null) {
        window.clearTimeout(saveResetTimer.current);
      }
      saveResetTimer.current = window.setTimeout(() => {
        setSaveLabel("Save Scores");
        saveResetTimer.current = null;
      }, 2000);
      return;
    }

    void (async () => {
      try {
        const base =
          gradingRaw != null &&
          typeof gradingRaw === "object" &&
          !Array.isArray(gradingRaw)
            ? gradingRaw
            : serializeGradingTemplate(template);
        const nextGrading = mergeCalculatorScoresIntoGrading(base, {
          yourScores,
          maxScores,
        });
        await patchGrading.mutateAsync(nextGrading);
        setGradingRaw(nextGrading);
        setSaveLabel("Saved");
        toast.add({
          title: "Scores saved",
          description: "Your calculator scores are saved to your account.",
          type: "success",
        });
        void postActivity({
          kind: "system",
          title: "Grade calculator used",
          detail: "Scores saved",
          entity: "Subject",
          entityId: subjectId,
        }).catch(() => {});
      } catch (err) {
        setSaveLabel("Save failed");
        toast.add({
          title: "Could not save scores",
          description:
            err instanceof ApiClientError
              ? err.message
              : "Check your connection and try again.",
          type: "error",
        });
      } finally {
        if (saveResetTimer.current != null) {
          window.clearTimeout(saveResetTimer.current);
        }
        saveResetTimer.current = window.setTimeout(() => {
          setSaveLabel("Save Scores");
          saveResetTimer.current = null;
        }, 2000);
      }
    })();
  }

  return (
    <div className="flex w-full min-w-0 flex-col gap-space-6 print:gap-space-4">
      {/* WHAT: Floating tinted glass header for Grade Calculator title, subtitle, and action buttons. RISK: Low */}
      <div className="gs-glass flex flex-col gap-space-3 rounded-[24px] p-space-4 sm:flex-row sm:items-center sm:justify-between sm:p-space-6">
        <div>
          <p className="text-body-sm text-text-secondary">Grade Calculator</p>
          <p className="text-caption text-text-muted">
            {template
              ? live
                ? "Live results from your CO assessment weights — Save Scores syncs to your account"
                : "Live results from your CO assessment weights — Save Scores keeps them on this device"
              : "Save a Grading System template first to run the calculator"}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-space-2">
          <Button
            variant="Ghost"
            size="md"
            disabled={!template || saving}
            onClick={resetAll}
          >
            <RotateCcw className="size-3.5" aria-hidden />
            Reset All
          </Button>
          <Button
            variant="Secondary"
            size="md"
            disabled={!template || saving}
            onClick={handleSaveScores}
          >
            <Save className="size-3.5" aria-hidden />
            {saveLabel}
          </Button>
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
            onApplySuggestions={(fills) => {
              setYourScores((prev) => {
                const next = { ...prev };
                for (const [taskId, value] of Object.entries(fills)) {
                  if ((prev[taskId] ?? "").trim() !== "") continue;
                  const maxRaw = maxScores[taskId] ?? "100";
                  const maxN = Number(maxRaw);
                  if (
                    !isAcceptableYourScoreInput(
                      value,
                      Number.isFinite(maxN) ? maxN : 100,
                    )
                  ) {
                    continue;
                  }
                  next[taskId] = value;
                }
                return next;
              });
            }}
          />

          {snapshot.cos.map((co) => (
            <CoScoreCard
              key={co.groupId}
              result={co}
              yourScores={yourScores}
              maxScores={maxScores}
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
            />
          ))}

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
