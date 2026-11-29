/**
 * WHAT: Zod schemas for privacy consent grant / withdraw.
 * HOW: Unticked separate purposes; ageBand required on grant.
 * RISK: High — legal records; keep purposes explicit.
 */

import { z } from "zod";

export const ageBandSchema = z.enum(["adult", "under18"]);

export const grantConsentSchema = z.object({
  /** Must match PRIVACY_NOTICE_VERSION on the server. */
  noticeVersion: z.string().trim().min(1),
  /** Required core processing consent — must be true. */
  corePrivacy: z.literal(true),
  /**
   * Optional product-improvement contact consent.
   * Declining must not block core features (stored even when false).
   */
  optionalProductUpdates: z.boolean(),
  ageBand: ageBandSchema,
  /**
   * Under-18: user attests a parent/guardian knows they use the app.
   * PLACEHOLDER operational guardian flow — attestation only for v1.
   */
  guardianAttested: z.boolean().optional(),
});

export const withdrawConsentSchema = z.object({
  /** Which purpose to withdraw. Core withdrawal re-gates the app. */
  purpose: z.enum(["core_privacy", "optional_product_updates"]),
});

export type GrantConsentInput = z.infer<typeof grantConsentSchema>;
export type WithdrawConsentInput = z.infer<typeof withdrawConsentSchema>;
