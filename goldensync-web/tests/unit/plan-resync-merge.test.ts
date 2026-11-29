/**
 * WHAT: Unit tests for syllabus re-sync plan merge.
 * Run: npm run test:unit -- tests/unit/plan-resync-merge.test.ts
 */

import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  mergePlanWeeksForResync,
  outcomesFromIngest,
} from "../../lib/domain/plan-resync-merge.ts";

describe("mergePlanWeeksForResync", () => {
  it("overlays topics and preserves status/notes", () => {
    const merged = mergePlanWeeksForResync(
      [
        {
          weekNumber: 1,
          topic: "Old",
          status: "Done",
          notes: "keep me",
          outcome: "CO1",
          activities: "Lab",
        },
      ],
      [{ weekNumber: 1, topic: "New topic" }, { weekNumber: 2, topic: "Week 2" }],
    );
    assert.equal(merged.length, 2);
    assert.equal(merged[0]?.topic, "New topic");
    assert.equal(merged[0]?.status, "Done");
    assert.equal(merged[0]?.notes, "keep me");
    assert.equal(merged[0]?.outcome, "CO1");
    assert.equal(merged[1]?.weekNumber, 2);
    assert.equal(merged[1]?.status, "Not started");
  });

  it("handles empty live + empty ingest", () => {
    assert.deepEqual(mergePlanWeeksForResync([], []), []);
  });
});

describe("outcomesFromIngest", () => {
  it("assigns positions", () => {
    const rows = outcomesFromIngest([
      { kind: "CO", code: "CO1", description: "One" },
      { kind: "CO", code: "CO2", description: "Two" },
    ]);
    assert.equal(rows[0]?.position, 0);
    assert.equal(rows[1]?.position, 1);
  });
});
