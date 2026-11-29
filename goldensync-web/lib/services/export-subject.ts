import "server-only";

// WHAT: Export one subject’s data as CSV or JSON for the owner.
// HOW: Loads detail + plan notes; rejects other users’ subjects.
// SCREEN: Export button on subject.
// EDIT: Which relations are included in export payload.
// KEEP: Owner-only — never accept subjectId without user check.
// KEEP: Do not invent server-side Grade Calculator scores (device-local only).
// RISK: High — data export + auth; CSV injection mitigated in domain/csv.

/**
 * Subject export CSV/JSON pack (architecture §10.4) — owner-scoped only.
 * Pack includes plan weeks, notes library, grading template, checklist.
 */

import { toCsv } from "@/lib/domain/csv";
import {
  buildExportCsvRows,
  buildExportJsonPack,
  EXPORT_PACK_EXCLUDES,
  EXPORT_PACK_INCLUDES,
} from "@/lib/domain/export-pack";
import { notFound, validationFailed } from "@/lib/http/errors";
import { getSubjectDetailForUser } from "@/lib/queries/subjects";
import { listPlanNotes } from "@/lib/services/plan-notes";

export type ExportFormat = "csv" | "json";

export { EXPORT_PACK_EXCLUDES, EXPORT_PACK_INCLUDES };

/** Build export payload for an owned subject. */
export async function exportSubject(
  userId: string,
  subjectId: string,
  format: ExportFormat,
): Promise<{ body: string; contentType: string; filename: string }> {
  const detail = await getSubjectDetailForUser(userId, subjectId);
  if (!detail) throw notFound();

  const notes = await listPlanNotes(userId, subjectId);
  const code = detail.courseCodeNorm.replace(/\s+/g, "_");
  const filename = `goldensync_${code}.${format}`;
  const exportedAt = new Date().toISOString();

  if (format === "json") {
    const pack = buildExportJsonPack(detail, notes, exportedAt);
    return {
      body: JSON.stringify(pack, null, 2),
      contentType: "application/json; charset=utf-8",
      filename,
    };
  }

  if (format !== "csv") {
    throw validationFailed("format must be csv or json.");
  }

  const rows = buildExportCsvRows(
    {
      courseCode: detail.courseCode,
      title: detail.title,
      units: detail.units,
      prerequisite: detail.prerequisite,
      effectivity: detail.effectivity,
      grading: detail.grading,
      policies: detail.policies,
      faculty: detail.faculty,
      outcomes: detail.outcomes,
      planWeeks: detail.planWeeks,
      assessments: detail.assessments,
      checklist: detail.checklist,
    },
    notes,
    exportedAt,
  );

  return {
    body: toCsv(["section", "key", "value", "extra"], rows),
    contentType: "text/csv; charset=utf-8",
    filename,
  };
}
