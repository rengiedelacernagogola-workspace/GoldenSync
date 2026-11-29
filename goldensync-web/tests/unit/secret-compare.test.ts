/**
 * Phase 4 F-08 — cron bearer compare uses constant-time equality.
 */

import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { secretsEqual } from "../../lib/http/secret-compare.ts";

describe("secretsEqual", () => {
  it("returns true for identical secrets", () => {
    assert.equal(secretsEqual("cron-secret-value", "cron-secret-value"), true);
  });

  it("returns false for different secrets of equal length", () => {
    assert.equal(secretsEqual("cron-secret-value", "cron-secret-valuX"), false);
  });

  it("returns false for different lengths without throwing", () => {
    assert.equal(secretsEqual("short", "much-longer-secret"), false);
  });
});
