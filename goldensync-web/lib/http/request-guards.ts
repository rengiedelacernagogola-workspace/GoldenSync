/**
 * WHAT: Shared mutation/session guards used by withApi and blob upload.
 * HOW: Same-origin for non-GET; soft-lock cookie blocks APIs while session is locked.
 * KEEP: Soft-lock and origin rules must stay aligned across all write entry points.
 * RISK: High — security; ask a developer before changing.
 */

import { parseSoftLockAtFromHeader } from "../auth/soft-lock.ts";
import { AppError } from "./errors.ts";

/** Reject cross-origin mutations (architecture §6.7). */
export function assertSameOrigin(request: Request): void {
  const method = request.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") return;

  const site = request.headers.get("sec-fetch-site");
  if (site === "same-origin" || site === "none" || site === null) {
    /* same-origin or non-browser / same-site missing — check Origin when present */
  } else if (site === "cross-site") {
    throw new AppError("UNAUTHENTICATED", "Cross-origin request blocked.");
  }

  const origin = request.headers.get("origin");
  if (!origin) return;
  const expected = new URL(request.url).origin;
  if (origin !== expected) {
    throw new AppError("UNAUTHENTICATED", "Cross-origin request blocked.");
  }
}

/**
 * Soft-lock cookie present → treat as logged out for APIs until Continue or hard logout.
 */
export function assertNotSoftLocked(cookieHeader: string | null): void {
  if (parseSoftLockAtFromHeader(cookieHeader) != null) {
    throw new AppError(
      "UNAUTHENTICATED",
      "Session is locked. Sign in again to continue.",
    );
  }
}
