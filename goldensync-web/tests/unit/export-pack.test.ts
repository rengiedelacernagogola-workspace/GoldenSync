/**
 * WHAT: Unit tests for export pack CSV/JSON shaping (empty notes/plan).
 * Run: npm run test:unit -- tests/unit/export-pack.test.ts
 */

import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { toCsv } from "../../lib/domain/csv.ts";
import {
  buildExportCsvRows,
  buildExportJsonPack,
  EXPORT_PACK_EXCLUDES,
} from "../../lib/domain/export-pack.ts";

const emptySubject = {
  courseCode: "ITE 14",
  title: "Integrative",
  units: "3",
  prerequisite: "",
  effectivity: "",
  grading: null,
  policies: null,
  faculty: null,
  outcomes: [],
  planWeeks: [],
  assessments: [],
  checklist: [],
};

describe("buildExportCsvRows", () => {
  it("still builds a valid CSV when notes and plan are empty", () => {
    const rows = buildExportCsvRows(emptySubject, [], "2026-11-29T00:00:00.000Z");
    assert.ok(rows.some((r) => r.section === "meta"));
    assert.ok(rows.some((r) => r.section === "subject"));
    assert.ok(rows.some((r) => r.section === "grading" && r.extra === "empty"));
    assert.equal(rows.filter((r) => r.section === "plan").length, 0);
    assert.equal(rows.filter((r) => r.section === "note").length, 0);

    const csv = toCsv(["section", "key", "value", "extra"], rows);
    assert.match(csv, /meta/);
    assert.match(csv, /excludes/);
    assert.match(csv, /ITE 14/);
  });

  it("includes plan and notes when present", () => {
    const rows = buildExportCsvRows(
      {
        ...emptySubject,
        grading: { version: 1 },
        planWeeks: [{ weekNumber: 1, topic: "Intro", notes: "hi" }],
      },
      [
        {
          id: "n1",
          title: "Lab tip",
          topic: "Week 1",
          body: "Bring laptop",
          importance: 2,
          pinned: true,
        },
      ],
      "2026-11-29T00:00:00.000Z",
    );
    assert.ok(rows.some((r) => r.section === "plan" && r.key === "W1"));
    assert.ok(rows.some((r) => r.section === "note" && r.key === "Lab tip"));
    assert.ok(rows.some((r) => r.section === "grading" && r.extra === "json"));
  });
});

describe("buildExportJsonPack", () => {
  it("documents calculator scores as included with grading", () => {
    const pack = buildExportJsonPack(emptySubject, [], "2026-11-29T00:00:00.000Z");
    assert.deepEqual(pack.meta.excludes, [...EXPORT_PACK_EXCLUDES]);
    assert.ok(pack.meta.includes.includes("calculatorScores"));
    assert.equal(pack.notes.length, 0);
    assert.match(pack.meta.note, /calculatorScores/i);
  });
});
