import "server-only";

/**
 * WHAT: Idempotency-Key validation + persist/replay for create POSTs.
 * HOW: Hash body → lookup (userId,key,route) → replay same JSON or run once and store.
 * SCREEN: Retried creates return the first success instead of a duplicate row.
 * KEEP: Unique (userId, key, route); conflict if same key with different body.
 * RISK: High — wrong replay can hide failures or duplicate writes.
 *
 * Idempotency-Key gate for create routes (architecture §5.4).
 */

import { NextResponse } from "next/server";

import { db } from "@/lib/db/client";
import { AppError, validationFailed } from "@/lib/http/errors";
import {
  decideIdempotencyReplay,
  hashRequestPayload,
} from "@/lib/http/idempotency-pure";
import { jsonOk } from "@/lib/http/response";

export { decideIdempotencyReplay, hashRequestPayload } from "@/lib/http/idempotency-pure";

/** Read and validate Idempotency-Key (required on create POSTs). */
export function requireIdempotencyKey(request: Request): string {
  const key = request.headers.get("idempotency-key")?.trim();
  if (!key) {
    throw validationFailed("Idempotency-Key header is required.");
  }
  if (key.length < 8 || key.length > 128) {
    throw validationFailed("Idempotency-Key must be 8–128 characters.");
  }
  return key;
}

export type RunIdempotentOptions<T> = {
  userId: string;
  request: Request;
  requestId: string;
  /** Stable route id, e.g. "POST /api/subjects". */
  route: string;
  /** Parsed body (or other fingerprint input). */
  body: unknown;
  /** HTTP status for a fresh success (default 200). */
  status?: number;
  execute: () => Promise<T>;
};

/**
 * Run execute once per (userId, key, route); replay stored JSON on retries.
 * Returns a Response so withApi can pass it through unchanged.
 */
export async function runIdempotent<T>(
  opts: RunIdempotentOptions<T>,
): Promise<Response> {
  const key = requireIdempotencyKey(opts.request);
  const requestHash = hashRequestPayload(opts.body);
  const status = opts.status ?? 200;

  const existing = await db.orm.public.IdempotencyKey.where({
    userId: opts.userId,
    key,
    route: opts.route,
  }).first();

  const decision = decideIdempotencyReplay(existing, requestHash);
  if (decision === "conflict") {
    throw new AppError(
      "IDEMPOTENCY_KEY_REUSED",
      "Idempotency-Key was already used with a different request body.",
    );
  }
  if (decision === "replay" && existing) {
    return NextResponse.json(existing.responseBody, {
      status: existing.responseStatus,
    });
  }

  const data = await opts.execute();
  const response = jsonOk(data, opts.requestId, { status });
  const responseBody: unknown = await response.clone().json();

  try {
    await db.orm.public.IdempotencyKey.create({
      userId: opts.userId,
      key,
      route: opts.route,
      requestHash,
      responseStatus: status,
      responseBody: structuredClone(responseBody) as never,
    });
  } catch {
    // Concurrent first writers: unique (userId, key, route) — re-read and replay/conflict.
    const raced = await db.orm.public.IdempotencyKey.where({
      userId: opts.userId,
      key,
      route: opts.route,
    }).first();
    if (raced && decideIdempotencyReplay(raced, requestHash) === "replay") {
      return NextResponse.json(raced.responseBody, {
        status: raced.responseStatus,
      });
    }
    if (raced) {
      throw new AppError(
        "IDEMPOTENCY_KEY_REUSED",
        "Idempotency-Key was already used with a different request body.",
      );
    }
    throw new AppError("INTERNAL", "Could not persist idempotency record.");
  }

  return response;
}
