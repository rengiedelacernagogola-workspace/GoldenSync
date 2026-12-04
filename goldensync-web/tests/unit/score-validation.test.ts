/**
 * WHAT: Validates scoreItemSchema — a score cannot be above its maximum.
 */

import assert from "node:assert/strict";
import { test } from "node:test";

import {
  batchScoresSchema,
  scoreItemSchemaChecked,
} from "../../lib/validation/score.ts";

const base = { assessmentId: "assess_test_1", version: null };

test("score equal to max is accepted", () => {
  const parsed = scoreItemSchemaChecked.safeParse({ ...base, score: 10, max: 10 });
  assert.equal(parsed.success, true);
});

test("score below max is accepted", () => {
  const parsed = scoreItemSchemaChecked.safeParse({ ...base, score: "7.5", max: "10" });
  assert.equal(parsed.success, true);
});

test("empty score (null) is accepted", () => {
  const parsed = scoreItemSchemaChecked.safeParse({ ...base, score: null, max: 10 });
  assert.equal(parsed.success, true);
});

test("score above max is rejected (numbers)", () => {
  const parsed = scoreItemSchemaChecked.safeParse({ ...base, score: 11, max: 10 });
  assert.equal(parsed.success, false);
});

test("score above max is rejected (numeric strings)", () => {
  const parsed = scoreItemSchemaChecked.safeParse({ ...base, score: "12.5", max: "10" });
  assert.equal(parsed.success, false);
});

test("batch is rejected when one row is above its max", () => {
  const parsed = batchScoresSchema.safeParse({
    items: [
      { ...base, score: 5, max: 10 },
      { ...base, assessmentId: "assess_test_2", score: 20, max: 10 },
    ],
  });
  assert.equal(parsed.success, false);
});
