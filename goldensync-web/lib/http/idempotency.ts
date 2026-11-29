import "server-only";

/**
 * WHAT: Idempotency-Key validation + persist/replay for create POSTs.
 * HOW: Reserve key before execute → run once → store response; replay on retries.
 * SCREEN: Retried creates return the first success instead of a duplicate row.
 * KEEP: Unique (userId, key, route); conflict if same key with different body.
 * RISK: High — wrong replay can hide failures or duplicate writes.
 *
 * Idempotency-Key gate for create routes (architecture §5.4).
 */

import { NextResponse } from "next/server";

import { db } from "@/lib/db/client";
import { AppError, validationFailed } from "@/lib/http/errors";
import { hashRequestPayload } from "@/lib/http/idempotency-pure";
import { jsonOk } from "@/lib/http/response";

export { decideIdempotencyReplay, hashRequestPayload } from "@/lib/http/idempotency-pure";

/** Marker stored while the first writer is still executing. */
const PENDING_BODY = { __idempotency: "pending" } as const;
const PENDING_STATUS = 0;

function isPendingRecord(row: {
  responseStatus: number;
  responseBody: unknown;
}): boolean {
  if (row.responseStatus !== PENDING_STATUS) return false;
  const body = row.responseBody;
  return (
    !!body &&
    typeof body === "object" &&
    (body as { __idempotency?: string }).__idempotency === "pending"
  );
}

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

async function lookupKey(userId: string, key: string, route: string) {
  return db.orm.public.IdempotencyKey.where({
    userId,
    key,
    route,
  }).first();
}

/**
 * Run execute once per (userId, key, route); replay stored JSON on retries.
 * Reserves the key before execute so overlapping retries cannot double-write.
 * Returns a Response so withApi can pass it through unchanged.
 */
export async function runIdempotent<T>(
  opts: RunIdempotentOptions<T>,
): Promise<Response> {
  const key = requireIdempotencyKey(opts.request);
  const requestHash = hashRequestPayload(opts.body);
  const status = opts.status ?? 200;

  const existing = await lookupKey(opts.userId, key, opts.route);

  if (existing) {
    if (existing.requestHash !== requestHash) {
      throw new AppError(
        "IDEMPOTENCY_KEY_REUSED",
        "Idempotency-Key was already used with a different request body.",
      );
    }
    if (isPendingRecord(existing)) {
      throw new AppError(
        "CONFLICT_VERSION",
        "A request with this Idempotency-Key is already in progress. Retry shortly.",
      );
    }
    return NextResponse.json(existing.responseBody, {
      status: existing.responseStatus,
    });
  }

  // Reserve the key before business write so concurrent duplicates lose the race.
  try {
    await db.orm.public.IdempotencyKey.create({
      userId: opts.userId,
      key,
      route: opts.route,
      requestHash,
      responseStatus: PENDING_STATUS,
      responseBody: structuredClone(PENDING_BODY) as never,
    });
  } catch {
    const raced = await lookupKey(opts.userId, key, opts.route);
    if (!raced) {
      throw new AppError("INTERNAL", "Could not reserve idempotency key.");
    }
    if (raced.requestHash !== requestHash) {
      throw new AppError(
        "IDEMPOTENCY_KEY_REUSED",
        "Idempotency-Key was already used with a different request body.",
      );
    }
    if (isPendingRecord(raced)) {
      throw new AppError(
        "CONFLICT_VERSION",
        "A request with this Idempotency-Key is already in progress. Retry shortly.",
      );
    }
    return NextResponse.json(raced.responseBody, {
      status: raced.responseStatus,
    });
  }

  let data: T;
  try {
    data = await opts.execute();
  } catch (err) {
    // Release reservation so a client retry can attempt again after failure.
    await db.orm.public.IdempotencyKey.where({
      userId: opts.userId,
      key,
      route: opts.route,
    }).delete();
    throw err;
  }

  const response = jsonOk(data, opts.requestId, { status });
  const responseBody: unknown = await response.clone().json();

  await db.orm.public.IdempotencyKey.where({
    userId: opts.userId,
    key,
    route: opts.route,
  }).update({
    responseStatus: status,
    responseBody: structuredClone(responseBody) as never,
  });

  return response;
}
