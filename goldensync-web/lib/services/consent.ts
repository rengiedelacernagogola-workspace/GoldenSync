import "server-only";

/**
 * WHAT: Grant / withdraw privacy consent and write ConsentRecord + AuditLog rows.
 * HOW: Validates notice version; under-18 requires guardianAttested; updates User stamps.
 * SCREEN: Consent gate + Account → Privacy.
 * RISK: High — legal records; do not invent notice versions.
 */

import { PRIVACY_NOTICE_VERSION } from "@/lib/legal/constants";
import { needsPrivacyConsent } from "@/lib/legal/consent";
import { db } from "@/lib/db";
import { notFound, validationFailed } from "@/lib/http/errors";
import type {
  GrantConsentInput,
  WithdrawConsentInput,
} from "@/lib/validation/consent";

type DbTx = Parameters<Parameters<typeof db.transaction>[0]>[0];

async function writeConsentRecord(
  input: {
    userId: string;
    noticeVersion: string;
    purpose: string;
    granted: boolean;
    ageBand?: string | null;
  },
  tx?: DbTx,
) {
  const orm = tx ? tx.orm.public : db.orm.public;
  await orm.ConsentRecord.create({
    userId: input.userId,
    noticeVersion: input.noticeVersion,
    purpose: input.purpose,
    granted: input.granted,
    ageBand: input.ageBand ?? null,
  });
}

/** Current consent status for GET /api/me/consent. */
export async function getConsentStatus(userId: string) {
  const user = await db.orm.public.User.where({ id: userId }).first();
  if (!user) throw notFound();

  return {
    noticeVersion: PRIVACY_NOTICE_VERSION,
    consentAt: user.consentAt,
    consentWithdrawnAt: user.consentWithdrawnAt,
    consentNoticeVersion: user.consentNoticeVersion,
    ageBand: user.ageBand,
    optionalUpdatesAt: user.optionalUpdatesAt,
    consentRequired: needsPrivacyConsent({
      consentAt: user.consentAt,
      consentWithdrawnAt: user.consentWithdrawnAt,
      consentNoticeVersion: user.consentNoticeVersion,
    }),
  };
}

/** Record core (+ optional) consent for the current notice version. */
export async function grantConsent(userId: string, input: GrantConsentInput) {
  if (input.noticeVersion !== PRIVACY_NOTICE_VERSION) {
    throw validationFailed(
      "Privacy notice version is out of date. Refresh and try again.",
    );
  }
  if (input.ageBand === "under18" && input.guardianAttested !== true) {
    throw validationFailed(
      "If you are under 18, confirm that a parent or guardian knows you use GoldenSync.",
    );
  }

  const user = await db.orm.public.User.where({ id: userId }).first();
  if (!user) throw notFound();

  const now = new Date();
  await db.transaction(async (tx) => {
    await tx.orm.public.User.where({ id: userId }).update({
      consentAt: now,
      consentWithdrawnAt: null,
      consentNoticeVersion: PRIVACY_NOTICE_VERSION,
      ageBand: input.ageBand,
      optionalUpdatesAt: input.optionalProductUpdates ? now : null,
    });

    await writeConsentRecord(
      {
        userId,
        noticeVersion: PRIVACY_NOTICE_VERSION,
        purpose: "core_privacy",
        granted: true,
        ageBand: input.ageBand,
      },
      tx,
    );
    await writeConsentRecord(
      {
        userId,
        noticeVersion: PRIVACY_NOTICE_VERSION,
        purpose: "optional_product_updates",
        granted: input.optionalProductUpdates,
        ageBand: input.ageBand,
      },
      tx,
    );

    await tx.orm.public.AuditLog.create({
      userId,
      action: "consent.grant",
      entity: "User",
      entityId: userId,
      metadata: {
        noticeVersion: PRIVACY_NOTICE_VERSION,
        ageBand: input.ageBand,
        optionalProductUpdates: input.optionalProductUpdates,
      },
    });
  });

  return getConsentStatus(userId);
}

/** Withdraw a purpose; core withdrawal re-opens the consent gate. */
export async function withdrawConsent(
  userId: string,
  input: WithdrawConsentInput,
) {
  const user = await db.orm.public.User.where({ id: userId }).first();
  if (!user) throw notFound();

  const now = new Date();

  await db.transaction(async (tx) => {
    if (input.purpose === "core_privacy") {
      await tx.orm.public.User.where({ id: userId }).update({
        consentAt: null,
        consentWithdrawnAt: now,
      });
    } else {
      await tx.orm.public.User.where({ id: userId }).update({
        optionalUpdatesAt: null,
      });
    }

    await writeConsentRecord(
      {
        userId,
        noticeVersion: user.consentNoticeVersion ?? PRIVACY_NOTICE_VERSION,
        purpose: input.purpose,
        granted: false,
        ageBand: user.ageBand,
      },
      tx,
    );

    await tx.orm.public.AuditLog.create({
      userId,
      action: "consent.withdraw",
      entity: "User",
      entityId: userId,
      metadata: { purpose: input.purpose },
    });
  });

  return getConsentStatus(userId);
}
