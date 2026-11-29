// WHAT: Pure helpers to shape export pack rows / meta (no I/O).
// HOW: Used by export-subject service; unit-tested for empty notes/plan.
// SCREEN: Export download CSV/JSON.
// KEEP: Document calculator scores as excluded — never invent server scores.
// RISK: Low.

/**
 * Export pack shaping — CSV rows + documented includes/excludes.
 */

export const EXPORT_PACK_EXCLUDES = [
  "Grade Calculator scores (stored only in this browser / device)",
] as const;

export const EXPORT_PACK_INCLUDES = [
  "subject",
  "outcomes",
  "planWeeks",
  "assessments",
  "checklist",
  "gradingTemplate",
  "notes",
  "policies",
  "faculty",
] as const;

export type ExportCsvRow = {
  section: string;
  key: string;
  value: string;
  extra: string;
};

export type ExportPackSubjectSlice = {
  courseCode: string;
  title: string;
  units: string;
  prerequisite?: string | null;
  effectivity?: string | null;
  grading: unknown;
  policies: unknown;
  faculty: unknown;
  outcomes: Array<{ code: string; description: string; kind: string }>;
  planWeeks: Array<{
    weekNumber: number;
    topic: string | null;
    notes: string | null;
  }>;
  assessments: Array<{ label: string; maxScore: string; position: number }>;
  checklist: Array<{ id: string; weekNumber: number; done: boolean }>;
};

export type ExportPackNoteSlice = {
  id: string;
  title: string;
  topic: string;
  body: string;
  importance: number;
  pinned: boolean;
};

/** Build CSV rows for a subject pack (empty arrays → meta + subject only). */
export function buildExportCsvRows(
  detail: ExportPackSubjectSlice,
  notes: ExportPackNoteSlice[],
  exportedAt: string,
): ExportCsvRow[] {
  const grading =
    detail.grading != null ? JSON.stringify(detail.grading) : "";

  const rows: ExportCsvRow[] = [
    {
      section: "meta",
      key: "exportedAt",
      value: exportedAt,
      extra: EXPORT_PACK_EXCLUDES.join("; "),
    },
    {
      section: "meta",
      key: "excludes",
      value: "calculator_scores",
      extra: EXPORT_PACK_EXCLUDES[0],
    },
    {
      section: "subject",
      key: detail.courseCode,
      value: detail.title,
      extra: detail.units,
    },
    {
      section: "subject",
      key: "prerequisite",
      value: detail.prerequisite ?? "",
      extra: detail.effectivity ?? "",
    },
    {
      section: "grading",
      key: "template",
      value: grading,
      extra: detail.grading == null ? "empty" : "json",
    },
    ...detail.outcomes.map((o) => ({
      section: "outcome",
      key: o.code,
      value: o.description,
      extra: o.kind,
    })),
    ...detail.planWeeks.map((w) => ({
      section: "plan",
      key: `W${w.weekNumber}`,
      value: w.topic ?? "",
      extra: w.notes ?? "",
    })),
    ...detail.assessments.map((a) => ({
      section: "assessment",
      key: a.label,
      value: a.maxScore,
      extra: String(a.position),
    })),
    ...detail.checklist.map((c) => ({
      section: "checklist",
      key: `W${c.weekNumber}`,
      value: c.done ? "done" : "open",
      extra: c.id,
    })),
    ...notes.map((n) => ({
      section: "note",
      key: n.title || n.id,
      value: n.body,
      extra: [n.topic, n.pinned ? "pinned" : "", `importance:${n.importance}`]
        .filter(Boolean)
        .join(" · "),
    })),
  ];

  if (detail.policies != null) {
    rows.push({
      section: "policies",
      key: "doc",
      value: JSON.stringify(detail.policies),
      extra: "",
    });
  }
  if (detail.faculty != null) {
    rows.push({
      section: "faculty",
      key: "doc",
      value: JSON.stringify(detail.faculty),
      extra: "",
    });
  }

  return rows;
}

/** JSON pack envelope (subject + notes + meta). */
export function buildExportJsonPack(
  detail: unknown,
  notes: unknown[],
  exportedAt: string,
) {
  return {
    meta: {
      version: 1 as const,
      exportedAt,
      format: "json" as const,
      includes: [...EXPORT_PACK_INCLUDES],
      excludes: [...EXPORT_PACK_EXCLUDES],
      note:
        "Grade Calculator scores live only in the browser and are not included. Re-enter scores after import if needed.",
    },
    subject: detail,
    notes,
  };
}
