// WHAT: Public health check — uptime JSON; optional ?deep=1 tests database (ops secret).
// HOW: withApi auth "none"; deep requires Authorization Bearer CRON_SECRET.
// RISK: High — deep mode probes DB; keep public body minimal.

/**
 * GET /api/health — liveness (+ optional DB check via ?deep=1, cron-secret gated).
 */

import { db } from "@/lib/db";
import { withApi } from "@/lib/http";
import { assertCronAuthorized } from "@/lib/http/cron-auth";
import { isGradeScaleConfirmed } from "@/lib/queries/grade-scale";

// WHAT: GET /api/health — shallow ok; deep needs CRON_SECRET and returns db status.
export const GET = withApi(
  { auth: "none", rateLimit: "none" },
  async (ctx) => {
    const url = new URL(ctx.request.url);
    const deep = url.searchParams.get("deep") === "1";

    const base = {
      ok: true as const,
      service: "goldensync-web",
      time: new Date().toISOString(),
    };

    if (!deep) return base;

    assertCronAuthorized(ctx.request);

    try {
      await db.orm.public.User.where({}).first();
      const gradeScaleConfirmed = await isGradeScaleConfirmed();
      return {
        ...base,
        env: process.env.VERCEL_ENV ?? process.env.NODE_ENV ?? "unknown",
        db: "ok" as const,
        gradeScaleConfirmed,
      };
    } catch (err) {
      ctx.log.error("health_db_failed", {
        message: err instanceof Error ? err.message : String(err),
      });
      return Response.json(
        {
          ok: false,
          service: "goldensync-web",
          time: new Date().toISOString(),
          db: "error",
        },
        { status: 503 },
      );
    }
  },
);
