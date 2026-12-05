/**
 * WHAT: Unit tests for /api/sync timestamp helpers.
 * Run: npm run test:unit -- tests/unit/sync-delta.test.ts
 */

import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  syncDeltaHasChanges,
  toEpochMs,
  touchedAfter,
} from "../../lib/domain/sync-delta.ts";

describe("toEpochMs", () => {
  it("parses ISO and Date", () => {
    assert.equal(toEpochMs("2026-12-05T00:00:00.000Z"), Date.parse("2026-12-05T00:00:00.000Z"));
    assert.equal(toEpochMs(new Date("2026-01-01T00:00:00.000Z")), Date.parse("2026-01-01T00:00:00.000Z"));
    assert.equal(toEpochMs("nope"), null);
  });
});

describe("touchedAfter", () => {
  const since = Date.parse("2026-12-05T10:00:00.000Z");

  it("detects updatedAt at or after since (inclusive cursor)", () => {
    assert.equal(
      touchedAfter({ updatedAt: "2026-12-05T11:00:00.000Z" }, since),
      true,
    );
    assert.equal(
      touchedAfter({ updatedAt: "2026-12-05T10:00:00.000Z" }, since),
      true,
    );
    assert.equal(
      touchedAfter({ updatedAt: "2026-12-05T09:00:00.000Z" }, since),
      false,
    );
  });

  it("detects soft-delete / archive after since", () => {
    assert.equal(
      touchedAfter({ deletedAt: "2026-12-05T10:00:01.000Z" }, since),
      true,
    );
    assert.equal(
      touchedAfter({ archivedAt: "2026-12-05T12:00:00.000Z" }, since),
      true,
    );
  });
});

describe("syncDeltaHasChanges", () => {
  it("is false when empty", () => {
    assert.equal(
      syncDeltaHasChanges({
        changed: { subjects: [] },
        deleted: { subjects: [] },
      }),
      false,
    );
  });

  it("is true when any changed or deleted", () => {
    assert.equal(
      syncDeltaHasChanges({
        changed: { subjects: [{ id: "1" }] },
        deleted: { subjects: [] },
      }),
      true,
    );
    assert.equal(
      syncDeltaHasChanges({
        changed: { subjects: [] },
        deleted: { subjects: ["1"] },
      }),
      true,
    );
  });
});
