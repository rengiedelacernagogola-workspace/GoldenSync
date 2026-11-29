/**
 * GET /api/me/consent — status · POST grant · DELETE withdraw.
 */

import {
  getConsentStatus,
  grantConsent,
  withdrawConsent,
} from "@/lib/services/consent";
import { unauthenticated, withApi } from "@/lib/http";
import {
  grantConsentSchema,
  withdrawConsentSchema,
} from "@/lib/validation/consent";

export const GET = withApi(
  { auth: "required", rateLimit: "read" },
  async (ctx) => {
    if (!ctx.userId) throw unauthenticated();
    return getConsentStatus(ctx.userId);
  },
);

export const POST = withApi(
  { auth: "required", body: grantConsentSchema, rateLimit: "write" },
  async (ctx) => {
    if (!ctx.userId) throw unauthenticated();
    ctx.log.info("consent_grant");
    return grantConsent(ctx.userId, ctx.body);
  },
);

export const DELETE = withApi(
  { auth: "required", body: withdrawConsentSchema, rateLimit: "write" },
  async (ctx) => {
    if (!ctx.userId) throw unauthenticated();
    ctx.log.info("consent_withdraw", { purpose: ctx.body.purpose });
    return withdrawConsent(ctx.userId, ctx.body);
  },
);
