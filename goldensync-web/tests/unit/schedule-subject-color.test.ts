/**
 * WHAT: Unit tests for My Schedule 15-color palette helpers.
 * Run: npm run test:unit -- tests/unit/schedule-subject-color.test.ts
 */

import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  SCHEDULE_COLOR_PALETTE,
  isScheduleColorKey,
  resolveScheduleColor,
  scheduleColorByKey,
  scheduleColorForCourseCode,
  suggestUniqueColorKey,
} from "../../lib/domain/schedule-subject-color.ts";

describe("schedule subject colors", () => {
  it("exposes exactly 15 single-color keys", () => {
    assert.equal(SCHEDULE_COLOR_PALETTE.length, 15);
    const keys = new Set(SCHEDULE_COLOR_PALETTE.map((c) => c.key));
    assert.equal(keys.size, 15);
  });

  it("isScheduleColorKey accepts palette keys only", () => {
    assert.equal(isScheduleColorKey("blue"), true);
    assert.equal(isScheduleColorKey("teal"), false);
    assert.equal(isScheduleColorKey(""), false);
  });

  it("scheduleColorByKey falls back to blue", () => {
    assert.equal(scheduleColorByKey("navy").label, "Navy");
    assert.equal(scheduleColorByKey("nope").key, "blue");
  });

  it("suggestUniqueColorKey skips used keys", () => {
    const first = suggestUniqueColorKey([]);
    assert.equal(first, "red");
    const second = suggestUniqueColorKey(["red", "orange"]);
    assert.equal(second, "yellow");
  });

  it("resolveScheduleColor prefers stored key over hash", () => {
    const byKey = resolveScheduleColor("gold", "CSC 103");
    assert.equal(byKey.key, "gold");
    const hashed = resolveScheduleColor(null, "CSC 103");
    assert.equal(hashed.key, scheduleColorForCourseCode("CSC 103").key);
  });

  it("hash fallback is stable for the same course code", () => {
    const a = scheduleColorForCourseCode("CSC 103");
    const b = scheduleColorForCourseCode("  csc   103 ");
    assert.equal(a.key, b.key);
  });
});
