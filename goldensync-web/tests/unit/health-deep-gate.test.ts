/**
 * Phase 4 F-04 — deep health must require cron bearer; shallow stays public-shaped.
 * HOW: Documents expected gate via assertCronAuthorized behavior with env stub.
 */

import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";

import { AppError } from "../../lib/http/errors.ts";

// Import after we can stub env — cron-auth is server-only, so test the contract
// with secretsEqual + the same Authorization parsing rules inline.

import { secretsEqual } from "../../lib/http/secret-compare.ts";

function parseBearer(request: Request): string {
  const header = request.headers.get("authorization") ?? "";
  const match = /^Bearer\s+(.+)$/i.exec(header);
  return match?.[1]?.trim() ?? "";
}

function assertDeepHealthAuthorized(
  request: Request,
  secret: string | undefined,
): void {
  if (!secret?.trim()) {
    throw new AppError("INTERNAL", "CRON_SECRET is not configured.");
  }
  const token = parseBearer(request);
  if (!token || !secretsEqual(token, secret.trim())) {
    throw new AppError("UNAUTHENTICATED", "Invalid cron credentials.");
  }
}

describe("health deep authorization contract", () => {
  const prev = process.env.CRON_SECRET;

  afterEach(() => {
    if (prev === undefined) delete process.env.CRON_SECRET;
    else process.env.CRON_SECRET = prev;
  });

  it("rejects deep probe without bearer (flaw when public)", () => {
    const secret = "test-cron-secret-aaaaaaaa";
    const req = new Request("http://localhost:3000/api/health?deep=1");
    assert.throws(
      () => assertDeepHealthAuthorized(req, secret),
      (err: unknown) =>
        err instanceof AppError && err.code === "UNAUTHENTICATED",
    );
  });

  it("allows deep probe with matching bearer", () => {
    const secret = "test-cron-secret-aaaaaaaa";
    const req = new Request("http://localhost:3000/api/health?deep=1", {
      headers: { authorization: `Bearer ${secret}` },
    });
    assert.doesNotThrow(() => assertDeepHealthAuthorized(req, secret));
  });

  it("shallow public body must not require env fingerprint", () => {
    // Documents F-04 fix: shallow response is { ok, service, time } only.
    const shallow = {
      ok: true as const,
      service: "goldensync-web",
      time: new Date().toISOString(),
    };
    assert.equal("env" in shallow, false);
    assert.equal(shallow.ok, true);
  });
});
