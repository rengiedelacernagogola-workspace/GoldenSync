/**
 * WHAT: Limits how many API calls one key can make in a time window.
 * HOW: Upstash Redis when configured (shared across Vercel instances); else in-memory Map.
 * SCREEN: Too many requests → rate-limit error to the user.
 * EDIT: Set UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN in production.
 * KEEP: Fail closed if Upstash is configured but unreachable.
 * RISK: High — security and abuse protection.
 */

import { Redis } from "@upstash/redis";

import {
  rateLimitBucketKey,
  rateLimitFromCount,
  type RateLimitResult,
} from "./rate-limit-pure.ts";

export type { RateLimitResult } from "./rate-limit-pure.ts";
export {
  rateLimitBucketKey,
  rateLimitFromCount,
  rateLimitWindow,
} from "./rate-limit-pure.ts";

type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();

let redisClient: Redis | null | undefined;

/** True when both Upstash REST env vars are set. */
export function isUpstashRateLimitConfigured(): boolean {
  return Boolean(
    process.env.UPSTASH_REDIS_REST_URL?.trim() &&
      process.env.UPSTASH_REDIS_REST_TOKEN?.trim(),
  );
}

function getRedis(): Redis | null {
  if (redisClient !== undefined) return redisClient;
  if (!isUpstashRateLimitConfigured()) {
    redisClient = null;
    return null;
  }
  redisClient = new Redis({
    url: process.env.UPSTASH_REDIS_REST_URL!,
    token: process.env.UPSTASH_REDIS_REST_TOKEN!,
  });
  return redisClient;
}

/** Test helper — clear in-memory buckets and cached Redis client. */
export function resetRateLimitBuckets(): void {
  buckets.clear();
  redisClient = undefined;
}

/** Drop expired in-memory windows so keys do not accumulate across resets. */
function pruneExpiredBuckets(now: number): void {
  for (const [k, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(k);
  }
}

/**
 * Synchronous in-memory limiter (unit tests + local fallback).
 * Prefer `enforceRateLimit` in request handlers.
 */
export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number,
  now: number = Date.now(),
): RateLimitResult {
  pruneExpiredBuckets(now);
  const { redisKey, resetAt } = rateLimitBucketKey(key, windowMs, now);
  const current = buckets.get(redisKey);
  if (!current || current.resetAt <= now) {
    buckets.set(redisKey, { count: 1, resetAt });
    return rateLimitFromCount(1, limit, resetAt);
  }
  current.count += 1;
  return rateLimitFromCount(current.count, limit, current.resetAt);
}

/** Atomic INCR + PEXPIRE-on-create (avoids orphan counters without TTL). */
const INCR_WITH_EXPIRE = `
local count = redis.call("INCR", KEYS[1])
if count == 1 then
  redis.call("PEXPIRE", KEYS[1], ARGV[1])
end
return count
`;

/**
 * Shared rate limit: Upstash fixed window when configured, else memory.
 * Throws Error with message "rate_limit_backend" if Upstash is configured but fails
 * (callers map to RATE_LIMITED / fail closed).
 */
export async function enforceRateLimit(
  key: string,
  limit: number,
  windowMs: number,
  now: number = Date.now(),
): Promise<RateLimitResult> {
  const redis = getRedis();
  if (!redis) {
    return checkRateLimit(key, limit, windowMs, now);
  }

  const { redisKey, resetAt } = rateLimitBucketKey(key, windowMs, now);
  try {
    const count = await redis.eval(INCR_WITH_EXPIRE, [redisKey], [windowMs]);
    return rateLimitFromCount(Number(count), limit, resetAt);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    throw new Error(`rate_limit_backend:${message}`);
  }
}
