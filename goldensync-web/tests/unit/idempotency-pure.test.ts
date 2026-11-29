/**
 * Phase 4 F-07 — idempotency hash + replay decision (no DB).
 */

import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  decideIdempotencyReplay,
  hashRequestPayload,
} from "../../lib/http/idempotency-pure.ts";

describe("hashRequestPayload", () => {
  it("is stable for the same object", () => {
    const a = hashRequestPayload({ semesterId: "s1", label: "A" });
    const b = hashRequestPayload({ semesterId: "s1", label: "A" });
    assert.equal(a, b);
    assert.equal(a.length, 64);
  });

  it("changes when the body changes", () => {
    const a = hashRequestPayload({ label: "A" });
    const b = hashRequestPayload({ label: "B" });
    assert.notEqual(a, b);
  });
});

describe("decideIdempotencyReplay", () => {
  const hash = hashRequestPayload({ x: 1 });

  it("misses when no row exists", () => {
    assert.equal(decideIdempotencyReplay(null, hash), "miss");
  });

  it("replays when hash matches (same key retry)", () => {
    assert.equal(
      decideIdempotencyReplay({ requestHash: hash }, hash),
      "replay",
    );
  });

  it("conflicts when key reused with different body", () => {
    assert.equal(
      decideIdempotencyReplay(
        { requestHash: hash },
        hashRequestPayload({ x: 2 }),
      ),
      "conflict",
    );
  });
});
