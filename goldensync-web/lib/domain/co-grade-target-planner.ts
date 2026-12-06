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
  /** Max points this task can add to its CO average when scored at 100%. */
  maxCoContribution: number;
};

export type PlanTargetGradeOptions = {
  /** When set, only open tasks in this CO are planned (against that CO’s average). */
  groupId?: string;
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
  opts?: PlanTargetGradeOptions,
): OpenTaskRef[] {
  const out: OpenTaskRef[] = [];
  for (const group of template.coGroups) {
    if (opts?.groupId && group.id !== opts.groupId) continue;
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
        maxCoContribution: taskWeight,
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
 * Evenly distribute needed % across open tasks (same fraction of each max).
 * Already-entered scores stay fixed. Blanks that stay blank contribute 0 today.
 * HOW: With `groupId`, plans against that CO’s average using only its open tasks.
 */
export function planTargetGrade(
  template: GradingTemplateDoc,
  scores: ScoreMaps,
  target: TargetGradePick,
  opts?: PlanTargetGradeOptions,
): TargetPlannerResult {
  const requiredFinalAverage = resolveTargetMinAverage(target);
  const current = computeCalculatorSnapshot(template, scores);
  const openTasks = listOpenTasks(template, scores, opts);
  const blockers: string[] = [];
  const scopedCo = opts?.groupId
    ? current.cos.find((c) => c.groupId === opts.groupId)
    : null;

  if (opts?.groupId && !scopedCo) {
    blockers.push("Selected course outcome was not found on this template.");
    return {
      feasible: false,
      target,
      requiredFinalAverage,
      currentFinalAverage: current.finalAverage,
      maxPossibleFinalAverage: current.finalAverage,
      gapPercent: requiredFinalAverage,
      openTasks,
      suggestions: [],
      projectedSnapshot: null,
      blockers,
    };
  }

  /* CO scope → raise that CO average; otherwise raise subject final average. */
  const currentAverage = scopedCo ? scopedCo.average : current.finalAverage;
  const sumCaps = openTasks.reduce(
    (s, t) => s + (scopedCo ? t.maxCoContribution : t.maxFinalContribution),
    0,
  );
  const maxPossibleFinalAverage = currentAverage + sumCaps;
  const gapPercent = Math.max(0, requiredFinalAverage - currentAverage);
  const scopeLabel = scopedCo ? `${scopedCo.code} average` : "final average";

  if (openTasks.length === 0) {
    const ok = currentAverage + 1e-9 >= requiredFinalAverage;
    if (!ok) {
      blockers.push(
        scopedCo
          ? `No open activities left in ${scopedCo.code}. Entered scores already fix this CO’s average.`
          : "No open activities left. Entered scores already fix your projected average.",
      );
    }
    return {
      feasible: ok,
      target,
      requiredFinalAverage,
      currentFinalAverage: currentAverage,
      maxPossibleFinalAverage: currentAverage,
      gapPercent,
      openTasks,
      suggestions: [],
      projectedSnapshot: current,
      blockers,
    };
  }

  /* Already at/above target — check before zero-weight open tasks reject. */
  if (gapPercent <= 1e-9) {
    return {
      feasible: true,
      target,
      requiredFinalAverage,
      currentFinalAverage: currentAverage,
      maxPossibleFinalAverage,
      gapPercent: 0,
      openTasks,
      suggestions: [],
      projectedSnapshot: current,
      blockers: [],
    };
  }

  if (sumCaps <= 0) {
    blockers.push(
      scopedCo
        ? `Open activities in ${scopedCo.code} have zero weight — cannot raise this CO’s average.`
        : "Open activities have zero weight — cannot raise the final average.",
    );
    return {
      feasible: false,
      target,
      requiredFinalAverage,
      currentFinalAverage: currentAverage,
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
      `Even with 100% on every open ${scopedCo ? scopedCo.code + " " : ""}activity, max ${scopeLabel} is ${maxPossibleFinalAverage.toFixed(2)}% (need ${requiredFinalAverage.toFixed(2)}%).`,
    );
    return {
      feasible: false,
      target,
      requiredFinalAverage,
      currentFinalAverage: currentAverage,
      maxPossibleFinalAverage,
      gapPercent,
      openTasks,
      suggestions: [],
      projectedSnapshot: null,
      blockers,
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
      rationale: scopedCo
        ? `Even share of +${gapPercent.toFixed(2)} pts across open ${scopedCo.code} activities`
        : `Even share of +${gapPercent.toFixed(2)} pts across open activities`,
    };
  });

  const projectedYour = { ...scores.yourScores };
  for (const s of suggestions) {
    projectedYour[s.taskId] = s.suggestedYourScoreRaw;
  }

  function projectedMetric(snap: CalculatorSnapshot): number {
    if (!opts?.groupId) return snap.finalAverage;
    return (
      snap.cos.find((c) => c.groupId === opts.groupId)?.average ??
      snap.finalAverage
    );
  }

  let projectedSnapshot = computeCalculatorSnapshot(template, {
    yourScores: projectedYour,
    maxScores: scores.maxScores,
  });

  /* Nudge if floating math still undershoots (rare). */
  if (
    projectedMetric(projectedSnapshot) + 1e-6 < requiredFinalAverage &&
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
    projectedSnapshot = computeCalculatorSnapshot(template, {
      yourScores: projectedYour,
      maxScores: scores.maxScores,
    });
  }

  if (projectedMetric(projectedSnapshot) + 1e-6 < requiredFinalAverage) {
    blockers.push(
      scopedCo
        ? `Could not allocate scores within ${scopedCo.code} activity maxima to reach this target.`
        : "Could not allocate scores within activity maxima to reach this target.",
    );
    return {
      feasible: false,
      target,
      requiredFinalAverage,
      currentFinalAverage: currentAverage,
      maxPossibleFinalAverage,
      gapPercent,
      openTasks,
      suggestions,
      projectedSnapshot,
      blockers,
    };
  }

  /* Intervention caps only apply to subject-level plans. */
  if (!scopedCo && target.kind === "numerical" && projectedSnapshot.status.forceNumerical) {
    const forced = Number(projectedSnapshot.status.forceNumerical);
    if (Number.isFinite(forced) && forced > target.grade + 1e-9) {
      /* Higher numerical = worse grade in CSU scale (5.0 worse than 3.0). */
      blockers.push(
        `Projected status caps the recorded grade at ${projectedSnapshot.status.forceNumerical} (${projectedSnapshot.status.forceLetter ?? ""}) due to intervention rules — better than that may not appear even if the average hits the band.`,
      );
    }
  }

  if (
    !scopedCo &&
    projectedSnapshot.status.kind === "FAILED" &&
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
    currentFinalAverage: currentAverage,
    maxPossibleFinalAverage,
    gapPercent,
    openTasks,
    suggestions,
    projectedSnapshot,
    blockers,
  };
}
