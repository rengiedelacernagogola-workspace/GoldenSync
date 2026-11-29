// WHAT: Tests fixed-window rate limiter used by API routes (memory path).
// HOW: `checkRateLimit` allows N then blocks; resets on next window bucket.
// SCREEN: Login throttle and upload rate limit error copy.
// EDIT: Limits and windows in `lib/config/limits.ts` / callers.
// KEEP: Without Upstash env, memory fallback is per-instance only.
// RISK: Medium — production should set UPSTASH_REDIS_REST_* for shared caps.
/**
 * F-03 — rate limit helper (memory + pure window math).
 * Run: npm run test:unit
 */

import assert from "node:assert/strict";
import { test } from "node:test";

import {
  checkRateLimit,
  resetRateLimitBuckets,
} from "../../lib/http/rate-limit.ts";
import {
  rateLimitBucketKey,
  rateLimitFromCount,
  rateLimitWindow,
} from "../../lib/http/rate-limit-pure.ts";

test("checkRateLimit allows up to limit then blocks", () => {
  resetRateLimitBuckets();
  const key = "test:rl";
  const now = 1_000_000;
  assert.equal(checkRateLimit(key, 2, 60_000, now).allowed, true);
  assert.equal(checkRateLimit(key, 2, 60_000, now).allowed, true);
  assert.equal(checkRateLimit(key, 2, 60_000, now).allowed, false);
});

test("checkRateLimit resets after window", () => {
  resetRateLimitBuckets();
  const key = "test:rl2";
  assert.equal(checkRateLimit(key, 1, 1000, 0).allowed, true);
  assert.equal(checkRateLimit(key, 1, 1000, 0).allowed, false);
  assert.equal(checkRateLimit(key, 1, 1000, 1001).allowed, true);
});

test("rateLimitWindow and bucket key are stable inside a window", () => {
  const { bucket, resetAt } = rateLimitWindow(60_000, 90_000);
  assert.equal(bucket, 1);
  assert.equal(resetAt, 120_000);
  const a = rateLimitBucketKey("write:u1", 60_000, 90_000);
  const b = rateLimitBucketKey("write:u1", 60_000, 119_999);
  assert.equal(a.redisKey, b.redisKey);
  assert.equal(a.resetAt, b.resetAt);
});

test("rateLimitFromCount blocks when count exceeds limit", () => {
  assert.equal(rateLimitFromCount(3, 2, 100).allowed, false);
  assert.equal(rateLimitFromCount(2, 2, 100).remaining, 0);
  assert.equal(rateLimitFromCount(1, 2, 100).remaining, 1);
});
