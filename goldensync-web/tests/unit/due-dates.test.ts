/**
 * WHAT: Unit tests for due-date helpers.
 * Run: npm run test:unit -- tests/unit/due-dates.test.ts
 */

import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  dueDateISOToUtcNoon,
  dueUrgency,
  formatDueLabel,
  isValidDueDateISO,
} from "../../lib/domain/due-dates.ts";

describe("due dates", () => {
  it("validates YYYY-MM-DD", () => {
    assert.equal(isValidDueDateISO("2026-11-29"), true);
    assert.equal(isValidDueDateISO("2026-13-01"), false);
    assert.equal(isValidDueDateISO(""), false);
  });

  it("classifies urgency", () => {
    assert.equal(dueUrgency("2026-11-28", "2026-11-29"), "overdue");
    assert.equal(dueUrgency("2026-11-29", "2026-11-29"), "today");
    assert.equal(dueUrgency("2026-12-02", "2026-11-29"), "soon");
    assert.equal(dueUrgency("2027-01-01", "2026-11-29"), "later");
    assert.equal(dueUrgency(null, "2026-11-29"), "none");
  });

  it("formats labels", () => {
    assert.match(formatDueLabel("2026-11-29", "2026-11-29") ?? "", /today/i);
  });

  it("maps to UTC noon", () => {
    const d = dueDateISOToUtcNoon("2026-11-29");
    assert.ok(d);
    assert.equal(d!.getUTCHours(), 12);
  });
});
