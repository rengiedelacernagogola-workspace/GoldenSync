// WHAT: Dashboard card preview of grade % from template + calculator scores.
// HOW: resolveGradingTemplate + resolveCalculatorScores (grading JSON, then local cache) + snapshot.
// SCREEN: Home / semester subject cards showing percent and scale label.
// EDIT: allowDefault flag and clamp logic for display.
// KEEP: Live subjects prefer Subject.grading.calculatorScores (server SSOT).
// RISK: Low.

/**
 * Per-subject estimated grade for dashboard cards.
 * Combines Subject.grading template + server/cache calculator scores.
 */

import {
  mergeScoresOntoTemplate,
  resolveCalculatorScores,
  templateTaskIds,
} from "@/lib/domain/calculator-scores-storage";
import {
  computeCalculatorSnapshot,
  defaultMaxScores,
  emptyYourScores,
  formatPct,
} from "@/lib/domain/co-grade-calculator";
import {
  DEFAULT_GRADING_TEMPLATE,
  tryParseGradingTemplate,
  type GradingTemplateDoc,
} from "@/lib/domain/grading-template";

export type EstimatedSubjectGrade = {
  percent: number;
  percentLabel: string;
  scaleLabel: string | null;
  hasScores: boolean;
  /** Numerical grade (1.0–5.0 scale) when scores exist; used for semester GWA. */
  numerical: number | null;
};

/** CO pass counts from the same calculator snapshot as dashboard grades. */
export type EstimatedCoProgress = {
  passedCount: number;
  totalCount: number;
  hasScores: boolean;
  percentLabel: string;
  scaleLabel: string | null;
};

function clampPercent(n: number): number {
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(100, n));
}

/** Resolve template from subject grading JSON (or default when allowDefault). */
export function resolveGradingTemplate(
  gradingRaw: unknown,
  allowDefault = false,
): GradingTemplateDoc | null {
  const parsed = tryParseGradingTemplate(gradingRaw);
  if (parsed) return parsed;
  if (allowDefault) return DEFAULT_GRADING_TEMPLATE;
  return null;
}

/**
 * Build estimated grade for a subject card from grading + saved scores.
 * Returns null when there is no usable grading template.
 */
export function estimateSubjectGrade(
  subjectId: string,
  gradingRaw: unknown,
  options?: { allowDefaultTemplate?: boolean },
): EstimatedSubjectGrade | null {
  const template = resolveGradingTemplate(
    gradingRaw,
    Boolean(options?.allowDefaultTemplate),
  );
  if (!template) return null;

  const empty = emptyYourScores(template);
  const defaults = defaultMaxScores(template);
  const saved = resolveCalculatorScores(subjectId, gradingRaw);
  const { yourScores, maxScores } = mergeScoresOntoTemplate(
    templateTaskIds(template),
    empty,
    defaults,
    saved,
  );
  const snapshot = computeCalculatorSnapshot(template, {
    yourScores,
    maxScores,
  });
  const percent = clampPercent(snapshot.finalAverage);
  const numericalRaw =
    snapshot.anyScoreEntered && snapshot.grade
      ? Number(snapshot.grade.numerical)
      : NaN;
  return {
    percent,
    percentLabel: snapshot.anyScoreEntered ? `${formatPct(percent)}%` : "—",
    scaleLabel:
      snapshot.anyScoreEntered && snapshot.grade
        ? `${snapshot.grade.numerical} (${snapshot.grade.letter})`
        : null,
    hasScores: snapshot.anyScoreEntered,
    numerical: Number.isFinite(numericalRaw) ? numericalRaw : null,
  };
}

/**
 * CO passing progress for Overview — same engine as Grade Calculator / card estimate.
 */
export function estimateCoProgress(
  subjectId: string,
  gradingRaw: unknown,
  options?: { allowDefaultTemplate?: boolean },
): EstimatedCoProgress | null {
  const template = resolveGradingTemplate(
    gradingRaw,
    Boolean(options?.allowDefaultTemplate),
  );
  if (!template) return null;

  const empty = emptyYourScores(template);
  const defaults = defaultMaxScores(template);
  const saved = resolveCalculatorScores(subjectId, gradingRaw);
  const { yourScores, maxScores } = mergeScoresOntoTemplate(
    templateTaskIds(template),
    empty,
    defaults,
    saved,
  );
  const snapshot = computeCalculatorSnapshot(template, {
    yourScores,
    maxScores,
  });
  const percent = clampPercent(snapshot.finalAverage);
  return {
    passedCount: snapshot.passedCount,
    totalCount: snapshot.cos.length,
    hasScores: snapshot.anyScoreEntered,
    percentLabel: snapshot.anyScoreEntered ? `${formatPct(percent)}%` : "—",
    scaleLabel:
      snapshot.anyScoreEntered && snapshot.grade
        ? `${snapshot.grade.numerical} (${snapshot.grade.letter})`
        : null,
  };
}
