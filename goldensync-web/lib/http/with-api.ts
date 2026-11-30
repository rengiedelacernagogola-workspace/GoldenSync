import "server-only";

/**
 * WHAT: Wrapper around every API route — login check, body check, rate limit, errors.
 * HOW: requestId → same-origin for writes → Clerk auth → ensureUser → Zod body → handler → JSON.
 * SCREEN: Nothing alone — powers all /api responses the UI calls.
 * KEEP: Auth modes and error mapping; do not bypass for "convenience".
 * RISK: High — this is the security front door for the API.
 *
 * withApi — request pipeline (architecture §5.1).
 * FLOW: requestId → origin (mutations) → Clerk auth → validate → handler → map errors.
 */

import { auth, currentUser } from "@clerk/nextjs/server";
import type { ZodType } from "zod";

import { ensureUser } from "@/lib/auth/ensure-user";
import { limits } from "@/lib/config/limits";
import { db } from "@/lib/db";
import {
  AppError,
  consentRequired,
  unauthenticated,
  validationFailed,
} from "@/lib/http/errors";
import { needsPrivacyConsent } from "@/lib/legal/consent";
import { enforceRateLimit } from "@/lib/http/rate-limit";
import {
  assertNotSoftLocked,
  assertSameOrigin,
} from "@/lib/http/request-guards";
import { errorToResponse, jsonOk } from "@/lib/http/response";
import { createLogger, newRequestId } from "@/lib/observability/logger";

export type AuthMode = "required" | "optional" | "none";

export type WithApiOptions<TBody> = {
  auth?: AuthMode;
  body?: ZodType<TBody>;
  /** read/write use per-user in-memory windows; none skips. */
  rateLimit?: "read" | "write" | "none";
};

export type ApiContext<TBody, TParams extends Record<string, string>> = {
  request: Request;
  requestId: string;
  /** Local User.id after ensureUser (null when auth is none/optional unsigned). */
  userId: string | null;
  clerkUserId: string | null;
  body: TBody;
  params: TParams;
  log: ReturnType<typeof createLogger>;
};

type RouteContext = { params: Promise<Record<string, string>> };

function isConsentExemptPath(pathname: string, method: string): boolean {
  if (pathname === "/api/me/consent") return true;
  if (pathname === "/api/me/export" && method === "GET") return true;
  if (pathname === "/api/me" && method === "DELETE") return true;
  return false;
}

/**
 * Wrap a Route Handler with auth, validation, and error mapping.
 * Handler may return a Response or a plain value (wrapped as { data, requestId }).
 */
export function withApi<
  TBody = undefined,
  TParams extends Record<string, string> = Record<string, string>,
>(
  options: WithApiOptions<TBody>,
  handler: (ctx: ApiContext<TBody, TParams>) => Promise<Response | unknown>,
) {
  const authMode: AuthMode = options.auth ?? "required";

  // WHAT: Second arg required (not optional) so Next.js ParamCheck accepts the handler type.
  return async (request: Request, routeCtx: RouteContext) => {
    const requestId = newRequestId();
    const log = createLogger(requestId);

    try {
      assertSameOrigin(request);

      let clerkUserId: string | null = null;
      let userId: string | null = null;

      if (authMode !== "none") {
        const session = await auth();
        clerkUserId = session.userId;
        if (authMode === "required" && !clerkUserId) {
          throw unauthenticated();
        }
        // WHAT: Soft-lock cookie present → treat as logged out for APIs until Continue or hard logout.
        // KEEP: Blocks data access while the UI looks signed out but Clerk session is still warm.
        if (clerkUserId) {
          assertNotSoftLocked(request.headers.get("cookie"));
          const clerk = await currentUser();
          const email =
            clerk?.primaryEmailAddress?.emailAddress ??
            clerk?.emailAddresses[0]?.emailAddress;
          if (!email) {
            throw unauthenticated("Email required on the Clerk account.");
          }
          const local = await ensureUser({
            clerkUserId,
            email,
            name: clerk?.fullName ?? clerk?.firstName ?? null,
          });
          userId = local.id;
        }
      }

      if (userId) {
        const pathname = new URL(request.url).pathname;
        if (!isConsentExemptPath(pathname, request.method)) {
          const user = await db.orm.public.User.where({ id: userId }).first();
          if (
            user &&
            needsPrivacyConsent({
              consentAt: user.consentAt,
              consentWithdrawnAt: user.consentWithdrawnAt,
              consentNoticeVersion: user.consentNoticeVersion,
            })
          ) {
            throw consentRequired();
          }
        }
      }

      const rateMode = options.rateLimit ?? "none";
      if (rateMode !== "none") {
        const identity = userId ?? clerkUserId ?? "anon";
        const perMin =
          rateMode === "write"
            ? limits.WRITE_RATE_PER_MINUTE
            : limits.READ_RATE_PER_MINUTE;
        try {
          const rl = await enforceRateLimit(
            `${rateMode}:${identity}`,
            perMin,
            60_000,
          );
          if (!rl.allowed) {
            throw new AppError(
              "RATE_LIMITED",
              "Too many requests. Try again shortly.",
            );
          }
        } catch (err) {
          if (err instanceof AppError) throw err;
          // Upstash configured but unreachable — fail closed (F-03).
          throw new AppError(
            "RATE_LIMITED",
            "Too many requests. Try again shortly.",
          );
        }
      }

      let body = undefined as TBody;
      if (options.body) {
        const contentType = request.headers.get("content-type") ?? "";
        if (!contentType.includes("application/json")) {
          throw validationFailed("Content-Type must be application/json.");
        }
        const raw: unknown = await request.json();
        const parsed = options.body.safeParse(raw);
        if (!parsed.success) {
          throw validationFailed("Check the highlighted fields.", parsed.error.flatten());
        }
        body = parsed.data;
      }

      const params = (await routeCtx.params) as TParams;

      const result = await handler({
        request,
        requestId,
        userId,
        clerkUserId,
        body,
        params,
        log,
      });

      if (result instanceof Response) return result;
      return jsonOk(result, requestId);
    } catch (err) {
      if (!(err instanceof AppError) || err.code === "INTERNAL") {
        log.error("api_unhandled", {
          err: err instanceof Error ? err.message : String(err),
        });
      } else {
        log.warn("api_error", { code: err.code });
      }
      return errorToResponse(requestId, err);
    }
  };
}
