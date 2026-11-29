/**
 * WHAT: Pure helpers — does this user still need a privacy consent gate?
 * HOW: Compares consentAt, withdrawn, and notice version to PRIVACY_NOTICE_VERSION.
 * SCREEN: ConsentGate and GET /api/me.consentRequired.
 * RISK: Medium — wrong logic locks users out or skips notice.
 */

import { PRIVACY_NOTICE_VERSION } from "./constants.ts";

export type ConsentSnapshot = {
  consentAt: Date | string | null | undefined;
  consentWithdrawnAt?: Date | string | null | undefined;
  consentNoticeVersion?: string | null | undefined;
};

/** True when the user must accept the current privacy notice before using the app. */
export function needsPrivacyConsent(snapshot: ConsentSnapshot): boolean {
  if (snapshot.consentWithdrawnAt) return true;
  if (!snapshot.consentAt) return true;
  if (snapshot.consentNoticeVersion !== PRIVACY_NOTICE_VERSION) return true;
  return false;
}
