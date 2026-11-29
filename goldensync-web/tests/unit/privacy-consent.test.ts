/**
 * WHAT: Unit tests for privacy consent gate helper and notice version stamping.
 */

import assert from "node:assert/strict";
import { test } from "node:test";

import { needsPrivacyConsent } from "../../lib/legal/consent.ts";
import { PRIVACY_NOTICE_VERSION } from "../../lib/legal/constants.ts";

test("needsPrivacyConsent is true when never consented", () => {
  assert.equal(
    needsPrivacyConsent({
      consentAt: null,
      consentWithdrawnAt: null,
      consentNoticeVersion: null,
    }),
    true,
  );
});

test("needsPrivacyConsent is true after withdrawal", () => {
  assert.equal(
    needsPrivacyConsent({
      consentAt: new Date(),
      consentWithdrawnAt: new Date(),
      consentNoticeVersion: PRIVACY_NOTICE_VERSION,
    }),
    true,
  );
});

test("needsPrivacyConsent is true on notice version mismatch", () => {
  assert.equal(
    needsPrivacyConsent({
      consentAt: new Date(),
      consentWithdrawnAt: null,
      consentNoticeVersion: "old-version",
    }),
    true,
  );
});

test("needsPrivacyConsent is false when current notice accepted", () => {
  assert.equal(
    needsPrivacyConsent({
      consentAt: new Date(),
      consentWithdrawnAt: null,
      consentNoticeVersion: PRIVACY_NOTICE_VERSION,
    }),
    false,
  );
});
