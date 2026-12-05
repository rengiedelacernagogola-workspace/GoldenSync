/**
 * WHAT: Unit tests for sync status label + kind derivation helpers.
 */

import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { syncStatusLabel } from "../../lib/offline/sync-status-label.ts";

describe("syncStatusLabel", () => {
  it("labels synced / syncing / failed", () => {
    assert.equal(syncStatusLabel("synced", 0), "Synced");
    assert.equal(syncStatusLabel("syncing", 2), "Syncing");
    assert.equal(syncStatusLabel("failed", 1), "Sync failed");
  });

  it("shows pending count when offline", () => {
    assert.equal(syncStatusLabel("offline", 0), "Offline");
    assert.equal(syncStatusLabel("offline", 3), "Offline · 3");
  });
});
