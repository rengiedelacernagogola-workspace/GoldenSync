// WHAT: Inverse target-grade planner on the live calculator engine.
// HOW: PURE; fills open (blank) tasks evenly to hit a band min average.
// SCREEN: Grade Calculator → Target grade panel.
// KEEP: Same rules as computeCalculatorSnapshot — do not invent a second engine.
// RISK: Medium — infeasible / intervention-cap cases must surface clearly.

/**
 * Target grade planner — suggest scores for open calculator activities.
 * Uses co-grade-calculator snapshot math only.
 */

import {
  computeCalculatorSnapshot,
  parsePercent,
  type CalculatorSnapshot,
} from "./co-grade-calculator.ts";
import { DETAILED_GRADE_BANDS } from "./grade-scale.ts";
import type { GradingTemplateDoc } from "./grading-template.ts";

export type TargetGradePick =
  | { kind: "percent"; minAverage: number }
  | { kind: "numerical"; grade: number };

export type OpenTaskRef = {
  taskId: string;
  groupId: string;
  coCode: string;
  taskLabel: string;
  maxScore: number;
  /** Max points this task can add to finalAverage when scored at 100%. */
  maxFinalContribution: number;
};

export type TargetPlannerSuggestion = {
  taskId: string;
  coCode: string;
  taskLabel: string;
  maxScore: number;
  suggestedYourScore: number;
  suggestedYourScoreRaw: string;
  rationale: string;
};

export type TargetPlannerResult = {
  feasible: boolean;
  target: TargetGradePick;
  requiredFinalAverage: number;
  currentFinalAverage: number;
  maxPossibleFinalAverage: number;
  gapPercent: number;
  openTasks: OpenTaskRef[];
  suggestions: TargetPlannerSuggestion[];
  projectedSnapshot: CalculatorSnapshot | null;
  blockers: string[];
};

type ScoreMaps = {
  yourScores: Record<string, string>;
  maxScores: Record<string, string>;
};

function parseMax(raw: string): number {
  if (raw.trim() === "") return 100;
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? n : 100;
}

/** Numerical grades students can aim for (excludes INC / DRP / W). */
export function selectableTargetBands() {
  return DETAILED_GRADE_BANDS.filter((b) => Number.isFinite(b.grade));
}

/** Min average % required to land in a numerical grade band. */
export function requiredAverageForNumerical(grade: number): number | null {
  const band = DETAILED_GRADE_BANDS.find((b) => b.grade === grade);
  return band ? band.minAverage : null;
}

export function resolveTargetMinAverage(target: TargetGradePick): number {
  if (target.kind === "percent") {
    return Math.max(0, Math.min(100, target.minAverage));
  }
  const min = requiredAverageForNumerical(target.grade);
  if (min == null) return 0;
  return min;
}

/** Tasks with blank your-score cells (open activities). */
export function listOpenTasks(
  template: GradingTemplateDoc,
  scores: ScoreMaps,
): OpenTaskRef[] {
  const out: OpenTaskRef[] = [];
  for (const group of template.coGroups) {
    const coWeight = parsePercent(group.weightPercent);
    for (const task of group.tasks) {
      const raw = scores.yourScores[task.id] ?? "";
      if (raw.trim() !== "") continue;
      const maxScore = parseMax(scores.maxScores[task.id] ?? "100");
      const taskWeight = parsePercent(task.weight);
      /* Max contribution to finalAverage when your = max. */
      const maxFinalContribution = taskWeight * (coWeight / 100);
      out.push({
        taskId: task.id,
        groupId: group.id,
        coCode: group.code,
        taskLabel: task.task,
        maxScore,
        maxFinalContribution,
      });
    }
  }
  return out;
}

function formatScore(n: number): string {
  if (!Number.isFinite(n)) return "0";
  const rounded = Math.round(n * 100) / 100;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2);
}

/**
 * Evenly distribute needed final-% across open tasks (same fraction of each max).
 * Already-entered scores stay fixed. Blanks that stay blank contribute 0 today.
 */
export function planTargetGrade(
  template: GradingTemplateDoc,
  scores: ScoreMaps,
  target: TargetGradePick,
): TargetPlannerResult {
  const requiredFinalAverage = resolveTargetMinAverage(target);
  const current = computeCalculatorSnapshot(template, scores);
  const openTasks = listOpenTasks(template, scores);
  const blockers: string[] = [];

  const sumCaps = openTasks.reduce((s, t) => s + t.maxFinalContribution, 0);
  const maxPossibleFinalAverage = current.finalAverage + sumCaps;
  const gapPercent = Math.max(0, requiredFinalAverage - current.finalAverage);

  if (openTasks.length === 0) {
    const ok = current.finalAverage + 1e-9 >= requiredFinalAverage;
    if (!ok) {
      blockers.push(
        "No open activities left. Entered scores already fix your projected average.",
      );
    }
    return {
      feasible: ok,
      target,
      requiredFinalAverage,
      currentFinalAverage: current.finalAverage,
      maxPossibleFinalAverage: current.finalAverage,
      gapPercent,
      openTasks,
      suggestions: [],
      projectedSnapshot: current,
      blockers,
    };
  }

  if (sumCaps <= 0) {
    blockers.push(
      "Open activities have zero weight — cannot raise the final average.",
    );
    return {
      feasible: false,
      target,
      requiredFinalAverage,
      currentFinalAverage: current.finalAverage,
      maxPossibleFinalAverage,
      gapPercent,
      openTasks,
      suggestions: [],
      projectedSnapshot: null,
      blockers,
    };
  }

  if (maxPossibleFinalAverage + 1e-9 < requiredFinalAverage) {
    blockers.push(
      `Even with 100% on every open activity, max average is ${maxPossibleFinalAverage.toFixed(2)}% (need ${requiredFinalAverage.toFixed(2)}%).`,
    );
    return {
      feasible: false,
      target,
      requiredFinalAverage,
      currentFinalAverage: current.finalAverage,
      maxPossibleFinalAverage,
      gapPercent,
      openTasks,
      suggestions: [],
      projectedSnapshot: null,
      blockers,
    };
  }

  /* Already at/above target with blanks as 0 — nothing to fill. */
  if (gapPercent <= 1e-9) {
    return {
      feasible: true,
      target,
      requiredFinalAverage,
      currentFinalAverage: current.finalAverage,
      maxPossibleFinalAverage,
      gapPercent: 0,
      openTasks,
      suggestions: [],
      projectedSnapshot: current,
      blockers: [],
    };
  }

  const fraction = gapPercent / sumCaps;
  const suggestions: TargetPlannerSuggestion[] = openTasks.map((t) => {
    const raw = Math.min(t.maxScore, Math.max(0, fraction * t.maxScore));
    /* Round up slightly so floating error still clears the band min. */
    const suggested = Math.min(
      t.maxScore,
      Math.ceil(raw * 100) / 100,
    );
    return {
      taskId: t.taskId,
      coCode: t.coCode,
      taskLabel: t.taskLabel,
      maxScore: t.maxScore,
      suggestedYourScore: suggested,
      suggestedYourScoreRaw: formatScore(suggested),
      rationale: `Even share of +${gapPercent.toFixed(2)} pts across open activities`,
    };
  });

  const projectedYour = { ...scores.yourScores };
  for (const s of suggestions) {
    projectedYour[s.taskId] = s.suggestedYourScoreRaw;
  }
  const projectedSnapshot = computeCalculatorSnapshot(template, {
    yourScores: projectedYour,
    maxScores: scores.maxScores,
  });

  /* Nudge if floating math still undershoots (rare). */
  if (
    projectedSnapshot.finalAverage + 1e-6 < requiredFinalAverage &&
    suggestions.length > 0
  ) {
    const first = suggestions[0]!;
    const bumped = Math.min(
      first.maxScore,
      first.suggestedYourScore + 0.01 * first.maxScore,
    );
    first.suggestedYourScore = bumped;
    first.suggestedYourScoreRaw = formatScore(bumped);
    projectedYour[first.taskId] = first.suggestedYourScoreRaw;
  }

  const projected = computeCalculatorSnapshot(template, {
    yourScores: projectedYour,
    maxScores: scores.maxScores,
  });

  if (projected.finalAverage + 1e-6 < requiredFinalAverage) {
    blockers.push(
      "Could not allocate scores within activity maxima to reach this target.",
    );
    return {
      feasible: false,
      target,
      requiredFinalAverage,
      currentFinalAverage: current.finalAverage,
      maxPossibleFinalAverage,
      gapPercent,
      openTasks,
      suggestions,
      projectedSnapshot: projected,
      blockers,
    };
  }

  /* Intervention caps: projected display grade may be forced below target. */
  if (
    target.kind === "numerical" &&
    projected.status.forceNumerical
  ) {
    const forced = Number(projected.status.forceNumerical);
    if (Number.isFinite(forced) && forced > target.grade + 1e-9) {
      /* Higher numerical = worse grade in CSU scale (5.0 worse than 3.0). */
      blockers.push(
        `Projected status caps the recorded grade at ${projected.status.forceNumerical} (${projected.status.forceLetter ?? ""}) due to intervention rules — better than that may not appear even if the average hits the band.`,
      );
    }
  }

  if (
    projected.status.kind === "FAILED" &&
    target.kind === "numerical" &&
    target.grade < 5
  ) {
    blockers.push(
      "Projected status is FAILED (more than half of COs below 60%). Intervention rules force 5.0 (E).",
    );
  }

  const feasible = blockers.length === 0;

  return {
    feasible,
    target,
    requiredFinalAverage,
    currentFinalAverage: current.finalAverage,
    maxPossibleFinalAverage,
    gapPercent,
    openTasks,
    suggestions,
    projectedSnapshot: projected,
    blockers,
  };
}
