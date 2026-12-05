// WHAT: Grade calculator scores — Postgres via Subject.grading.calculatorScores; localStorage is cache/demo only.
// HOW: extract/merge helpers for grading JSON; localStorage key gs-calculator-scores:{subjectId} for seed/offline cache.
// SCREEN: Grade Calculator Save Scores; dashboard estimated grades.
// EDIT: Payload shape + grading key name `calculatorScores`.
// KEEP: Demo `seed` stays device-only. Live subjects prefer grading JSON (server SSOT).
// RISK: Medium — template Save must preserve calculatorScores (see merge helpers).

/**
 * Calculator scores payload (server: Subject.grading.calculatorScores; cache: localStorage).
 */

export type CalculatorScoresPayload = {
  yourScores: Record<string, string>;
  maxScores: Record<string, string>;
  savedAt: string;
};

const GRADING_SCORES_KEY = "calculatorScores";

/** Read scores embedded in Subject.grading JSON (null if missing). */
export function extractCalculatorScoresFromGrading(
  gradingRaw: unknown,
): CalculatorScoresPayload | null {
  if (gradingRaw == null || typeof gradingRaw !== "object" || Array.isArray(gradingRaw)) {
    return null;
  }
  const raw = (gradingRaw as Record<string, unknown>)[GRADING_SCORES_KEY];
  if (raw == null || typeof raw !== "object" || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  const yourScores = asStringMap(obj.yourScores);
  const maxScores = asStringMap(obj.maxScores);
  if (!yourScores || !maxScores) return null;
  const savedAt =
    typeof obj.savedAt === "string" && obj.savedAt.trim()
      ? obj.savedAt
      : new Date().toISOString();
  return { yourScores, maxScores, savedAt };
}

/**
 * Attach or clear calculatorScores on a grading object without wiping the template.
 * Pass scores=null to remove the key (Reset All on a live subject).
 */
export function mergeCalculatorScoresIntoGrading(
  gradingRaw: unknown,
  scores: {
    yourScores: Record<string, string>;
    maxScores: Record<string, string>;
  } | null,
): Record<string, unknown> {
  const base: Record<string, unknown> =
    gradingRaw != null &&
    typeof gradingRaw === "object" &&
    !Array.isArray(gradingRaw)
      ? { ...(gradingRaw as Record<string, unknown>) }
      : { version: 1 };
  if (scores == null) {
    delete base[GRADING_SCORES_KEY];
    return base;
  }
  base[GRADING_SCORES_KEY] = {
    yourScores: { ...scores.yourScores },
    maxScores: { ...scores.maxScores },
    savedAt: new Date().toISOString(),
  } satisfies CalculatorScoresPayload;
  return base;
}

/**
 * Prefer server grading scores; fall back to localStorage cache (migration / offline).
 * Demo subjectId "seed" is localStorage-only.
 */
export function resolveCalculatorScores(
  subjectId: string,
  gradingRaw: unknown,
): CalculatorScoresPayload | null {
  if (subjectId.trim() === "seed") return loadCalculatorScores(subjectId);
  return (
    extractCalculatorScoresFromGrading(gradingRaw) ??
    loadCalculatorScores(subjectId)
  );
}

/** Keep existing calculatorScores when saving a grading template doc. */
export function preserveCalculatorScoresOnTemplate(
  templatePayload: Record<string, unknown>,
  gradingRaw: unknown,
): Record<string, unknown> {
  const existing = extractCalculatorScoresFromGrading(gradingRaw);
  if (!existing) return { ...templatePayload };
  return {
    ...templatePayload,
    [GRADING_SCORES_KEY]: existing,
  };
}

function storageKey(subjectId: string): string {
  const id = subjectId.trim() || "seed";
  return `gs-calculator-scores:${id}`;
}

function asStringMap(raw: unknown): Record<string, string> | null {
  if (raw == null || typeof raw !== "object" || Array.isArray(raw)) return null;
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof v === "string") out[k] = v;
    else if (typeof v === "number" && Number.isFinite(v)) out[k] = String(v);
  }
  return out;
}

/** Read saved scores for a subject (null if missing/corrupt). */
export function loadCalculatorScores(
  subjectId: string,
): CalculatorScoresPayload | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(storageKey(subjectId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    if (parsed == null || typeof parsed !== "object" || Array.isArray(parsed)) {
      return null;
    }
    const obj = parsed as Record<string, unknown>;
    const yourScores = asStringMap(obj.yourScores);
    const maxScores = asStringMap(obj.maxScores);
    if (!yourScores || !maxScores) return null;
    const savedAt =
      typeof obj.savedAt === "string" && obj.savedAt.trim()
        ? obj.savedAt
        : new Date().toISOString();
    return { yourScores, maxScores, savedAt };
  } catch {
    return null;
  }
}

/** Persist current score maps for a subject. */
export function saveCalculatorScores(
  subjectId: string,
  maps: {
    yourScores: Record<string, string>;
    maxScores: Record<string, string>;
  },
): boolean {
  if (typeof window === "undefined") return false;
  try {
    const payload: CalculatorScoresPayload = {
      yourScores: { ...maps.yourScores },
      maxScores: { ...maps.maxScores },
      savedAt: new Date().toISOString(),
    };
    window.localStorage.setItem(storageKey(subjectId), JSON.stringify(payload));
    window.dispatchEvent(new Event("gs-calculator-scores"));
    return true;
  } catch {
    return false;
  }
}

/** Remove saved scores for a subject (Reset All). */
export function clearCalculatorScores(subjectId: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(storageKey(subjectId));
    window.dispatchEvent(new Event("gs-calculator-scores"));
  } catch {
    /* ignore */
  }
}

/** Remove calculator scores for many subjects (semester wipe). */
export function clearCalculatorScoresForSubjects(subjectIds: string[]): void {
  if (typeof window === "undefined" || subjectIds.length === 0) return;
  try {
    for (const id of subjectIds) {
      window.localStorage.removeItem(storageKey(id));
    }
    window.dispatchEvent(new Event("gs-calculator-scores"));
  } catch {
    /* ignore */
  }
}

/**
 * Merge saved maps onto template task ids (drop stale keys, fill missing).
 */
export function mergeScoresOntoTemplate(
  taskIds: string[],
  emptyYour: Record<string, string>,
  defaultMax: Record<string, string>,
  saved: CalculatorScoresPayload | null,
): { yourScores: Record<string, string>; maxScores: Record<string, string> } {
  const yourScores: Record<string, string> = { ...emptyYour };
  const maxScores: Record<string, string> = { ...defaultMax };
  if (!saved) return { yourScores, maxScores };

  for (const id of taskIds) {
    if (Object.prototype.hasOwnProperty.call(saved.yourScores, id)) {
      yourScores[id] = saved.yourScores[id] ?? "";
    }
    if (Object.prototype.hasOwnProperty.call(saved.maxScores, id)) {
      const m = saved.maxScores[id];
      if (m != null && m.trim() !== "") maxScores[id] = m;
    }
  }
  return { yourScores, maxScores };
}

/** Collect task ids from a grading template-like structure. */
export function templateTaskIds(
  template: { coGroups: Array<{ tasks: Array<{ id: string }> }> },
): string[] {
  const ids: string[] = [];
  for (const g of template.coGroups) {
    for (const t of g.tasks) ids.push(t.id);
  }
  return ids;
}
