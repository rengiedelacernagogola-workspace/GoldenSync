// WHAT: Merge PDF-extracted plan topics onto existing plan weeks (preserve progress).
// HOW: PURE; overlay ingest topics by weekNumber; keep status/notes/activities/outcome.
// SCREEN: Syllabus re-sync patch path.
// KEEP: Prefer patch over full replace-subject archive.
// RISK: Low.

/**
 * Plan week merge for syllabus re-sync (client orchestration).
 */

export type LivePlanWeek = {
  weekNumber: number;
  position?: number;
  topic?: string | null;
  outcome?: string | null;
  activities?: string | null;
  status?: "Not started" | "In progress" | "Done" | "No class";
  notes?: string | null;
};

export type IngestPlanWeek = {
  weekNumber: number;
  topic?: string | null;
};

export type MergedPlanWeek = {
  weekNumber: number;
  position: number;
  topic: string | null;
  outcome: string | null;
  activities: string | null;
  status: "Not started" | "In progress" | "Done" | "No class";
  notes: string | null;
};

/**
 * Overlay ingest topics onto live weeks. New week numbers from ingest are appended.
 * Existing status / notes / outcome / activities are preserved.
 */
export function mergePlanWeeksForResync(
  live: LivePlanWeek[],
  ingest: IngestPlanWeek[],
): MergedPlanWeek[] {
  const byWeek = new Map<number, MergedPlanWeek>();

  for (const w of live) {
    byWeek.set(w.weekNumber, {
      weekNumber: w.weekNumber,
      position: w.position ?? w.weekNumber,
      topic: w.topic ?? null,
      outcome: w.outcome ?? null,
      activities: w.activities ?? null,
      status: w.status ?? "Not started",
      notes: w.notes ?? null,
    });
  }

  for (const row of ingest) {
    const n = row.weekNumber;
    if (!Number.isFinite(n) || n < 1) continue;
    const topic = (row.topic ?? "").trim() || null;
    const existing = byWeek.get(n);
    if (existing) {
      if (topic) existing.topic = topic;
      continue;
    }
    byWeek.set(n, {
      weekNumber: n,
      position: n,
      topic,
      outcome: null,
      activities: null,
      status: "Not started",
      notes: null,
    });
  }

  return [...byWeek.values()].sort((a, b) => a.weekNumber - b.weekNumber);
}

export type IngestOutcome = {
  kind: "PEO" | "PO" | "CO";
  code: string;
  description: string;
};

/** Map ingest outcomes to replaceOutcomes payload with positions. */
export function outcomesFromIngest(outcomes: IngestOutcome[]) {
  return outcomes.map((o, i) => ({
    kind: o.kind,
    code: o.code,
    description: o.description,
    position: i,
  }));
}
