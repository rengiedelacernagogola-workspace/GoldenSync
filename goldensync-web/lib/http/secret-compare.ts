/**
 * WHAT: Constant-time string compare for secrets (cron bearer, etc.).
 * HOW: Buffer length check then crypto.timingSafeEqual.
 * KEEP: Never log compared values. RISK: High — auth.
 */

import { timingSafeEqual } from "node:crypto";

/** True when both strings are equal length and match in constant time. */
export function secretsEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}
