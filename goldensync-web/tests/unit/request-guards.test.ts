/**
 * Phase 4 F-02 — soft-lock and same-origin guards block abuse cases.
 */

import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { AppError } from "../../lib/http/errors.ts";
import {
  assertNotSoftLocked,
  assertSameOrigin,
} from "../../lib/http/request-guards.ts";
import { SOFT_LOCK_COOKIE } from "../../lib/auth/soft-lock.ts";

describe("assertSameOrigin", () => {
  it("allows GET without origin checks", () => {
    const req = new Request("http://localhost:3000/api/x", { method: "GET" });
    assert.doesNotThrow(() => assertSameOrigin(req));
  });

  it("blocks cross-site POST (demonstrates pre-fix gap for blob uploads)", () => {
    const req = new Request("http://localhost:3000/api/blob/upload", {
      method: "POST",
      headers: {
        "sec-fetch-site": "cross-site",
        origin: "https://evil.example",
      },
    });
    assert.throws(
      () => assertSameOrigin(req),
      (err: unknown) =>
        err instanceof AppError && err.code === "UNAUTHENTICATED",
    );
  });

  it("allows same-origin POST", () => {
    const req = new Request("http://localhost:3000/api/blob/upload", {
      method: "POST",
      headers: {
        "sec-fetch-site": "same-origin",
        origin: "http://localhost:3000",
      },
    });
    assert.doesNotThrow(() => assertSameOrigin(req));
  });
});

describe("assertNotSoftLocked", () => {
  it("allows requests without soft-lock cookie", () => {
    assert.doesNotThrow(() => assertNotSoftLocked(null));
    assert.doesNotThrow(() => assertNotSoftLocked("session=abc"));
  });

  it("blocks when soft-lock cookie is present (blob must match withApi)", () => {
    const cookie = `${SOFT_LOCK_COOKIE}=${Date.now()}; Path=/`;
    assert.throws(
      () => assertNotSoftLocked(cookie),
      (err: unknown) =>
        err instanceof AppError &&
        err.code === "UNAUTHENTICATED" &&
        err.message.includes("locked"),
    );
  });
});
