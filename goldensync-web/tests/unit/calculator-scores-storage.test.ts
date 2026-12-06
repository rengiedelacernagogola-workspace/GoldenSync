/**
 * WHAT: Unit tests for grading JSON calculatorScores helpers (server SSOT).
 * Run: npm run test:unit -- tests/unit/calculator-scores-storage.test.ts
 */

import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  extractCalculatorScoresFromGrading,
  mergeCalculatorScoresIntoGrading,
  preserveCalculatorScoresOnTemplate,
} from "../../lib/domain/calculator-scores-storage.ts";

describe("calculatorScores in Subject.grading", () => {
  it("extracts embedded scores", () => {
    const grading = {
      version: 1,
      coGroups: [],
      calculatorScores: {
        yourScores: { "co1-t1": "10" },
        maxScores: { "co1-t1": "20" },
        savedAt: "2026-12-05T00:00:00.000Z",
      },
    };
    const scores = extractCalculatorScoresFromGrading(grading);
    assert.deepEqual(scores?.yourScores, { "co1-t1": "10" });
    assert.deepEqual(scores?.maxScores, { "co1-t1": "20" });
  });

  it("merges scores without wiping template fields", () => {
    const next = mergeCalculatorScoresIntoGrading(
      { version: 1, domainNote: "keep" },
      { yourScores: { a: "1" }, maxScores: { a: "2" } },
    );
    assert.equal(next.version, 1);
    assert.equal(next.domainNote, "keep");
    const scores = extractCalculatorScoresFromGrading(next);
    assert.equal(scores?.yourScores.a, "1");
  });

  it("clears scores when merge scores is null", () => {
    const next = mergeCalculatorScoresIntoGrading(
      {
        version: 1,
        calculatorScores: {
          yourScores: { a: "1" },
          maxScores: { a: "2" },
          savedAt: "x",
        },
      },
      null,
    );
    assert.equal(extractCalculatorScoresFromGrading(next), null);
  });

  it("preserves scores when saving a template payload", () => {
    const out = preserveCalculatorScoresOnTemplate(
      { version: 1, coGroups: [] },
      {
        version: 1,
        calculatorScores: {
          yourScores: { t: "5" },
          maxScores: { t: "10" },
          savedAt: "2026-12-05T00:00:00.000Z",
        },
      },
    );
    assert.deepEqual(extractCalculatorScoresFromGrading(out)?.yourScores, {
      t: "5",
    });
  });
});
