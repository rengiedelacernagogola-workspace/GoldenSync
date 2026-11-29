/**
 * WHAT: Unit tests for semester GWA (unit-weighted).
 * Run: npm run test:unit -- tests/unit/semester-gwa.test.ts
 */

import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { computeSemesterGwa } from "../../lib/domain/semester-gwa.ts";

describe("computeSemesterGwa", () => {
  it("returns null GWA when empty", () => {
    const s = computeSemesterGwa([]);
    assert.equal(s.gwa, null);
    assert.equal(s.gwaLabel, "—");
    assert.equal(s.passing, null);
    assert.equal(s.subjectsTotal, 0);
  });

  it("excludes unscored and zero-unit subjects", () => {
    const s = computeSemesterGwa([
      { units: 3, numerical: 2.0 },
      { units: 3, numerical: null },
      { units: 0, numerical: 1.0 },
    ]);
    assert.equal(s.subjectsWithGrades, 1);
    assert.equal(s.subjectsTotal, 3);
    assert.equal(s.gwa, 2);
    assert.equal(s.passing, true);
  });

  it("computes unit-weighted average", () => {
    // (1.5*3 + 3.0*2) / 5 = 10.5 / 5 = 2.1
    const s = computeSemesterGwa([
      { units: 3, numerical: 1.5 },
      { units: 2, numerical: 3.0 },
    ]);
    assert.equal(s.gwa, 2.1);
    assert.equal(s.gwaLabel, "2.10");
    assert.equal(s.passing, true);
  });

  it("rounds decimal ties half-up (1.275 → 1.28)", () => {
    // (1.25*3 + 1.25*3 + 1.25*3 + 1.5*1) / 10 = 12.75 / 10 = 1.275
    const s = computeSemesterGwa([
      { units: 3, numerical: 1.25 },
      { units: 3, numerical: 1.25 },
      { units: 3, numerical: 1.25 },
      { units: 1, numerical: 1.5 },
    ]);
    assert.equal(s.gwa, 1.28);
    assert.equal(s.gwaLabel, "1.28");
  });

  it("marks failing when GWA > 3.0", () => {
    const s = computeSemesterGwa([
      { units: 3, numerical: 5.0 },
      { units: 3, numerical: 4.0 },
    ]);
    assert.equal(s.gwa, 4.5);
    assert.equal(s.passing, false);
  });

  it("marks passing at exactly 3.0", () => {
    const s = computeSemesterGwa([{ units: 3, numerical: 3.0 }]);
    assert.equal(s.gwa, 3);
    assert.equal(s.passing, true);
  });
});
