/**
 * WHAT: Pure idempotency helpers (hash + replay decision) — safe for unit tests.
 * HOW: SHA-256 of JSON body; miss / replay / conflict from stored hash.
 * RISK: Medium — keep hashes stable or clients get false conflicts.
 */

import { createHash } from "node:crypto";

/** Stable SHA-256 of the JSON body (or null). */
export function hashRequestPayload(payload: unknown): string {
  const json = JSON.stringify(payload ?? null);
  return createHash("sha256").update(json).digest("hex");
}

/** Pure decision for replay vs conflict vs miss. */
export function decideIdempotencyReplay(
  existing: { requestHash: string } | null,
  requestHash: string,
): "miss" | "replay" | "conflict" {
  if (existing == null) return "miss";
  if (existing.requestHash !== requestHash) return "conflict";
  return "replay";
}
