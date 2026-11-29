/**
 * WHAT: Pure fixed-window math for rate limits (shared by memory + Redis).
 * HOW: Bucket id = floor(now / windowMs); resetAt = next bucket start.
 * RISK: Medium — changing window math changes effective limits.
 */

export type RateLimitResult = {
  allowed: boolean;
  remaining: number;
  resetAt: number;
};

/** Fixed-window bucket id and reset timestamp for `now`. */
export function rateLimitWindow(
  windowMs: number,
  now: number = Date.now(),
): { bucket: number; resetAt: number } {
  const bucket = Math.floor(now / windowMs);
  return { bucket, resetAt: (bucket + 1) * windowMs };
}

/** Redis / Map key for one identity + window bucket. */
export function rateLimitBucketKey(
  key: string,
  windowMs: number,
  now: number = Date.now(),
): { redisKey: string; resetAt: number } {
  const { bucket, resetAt } = rateLimitWindow(windowMs, now);
  return { redisKey: `rl:${key}:${bucket}`, resetAt };
}

/** Apply count after increment against limit. */
export function rateLimitFromCount(
  count: number,
  limit: number,
  resetAt: number,
): RateLimitResult {
  if (count > limit) {
    return { allowed: false, remaining: 0, resetAt };
  }
  return { allowed: true, remaining: Math.max(0, limit - count), resetAt };
}
