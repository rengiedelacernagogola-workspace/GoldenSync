/**
 * WHAT: Validates grantConsentSchema — core required, optional free, under18 guardian.
 */

import assert from "node:assert/strict";
import { test } from "node:test";

import { PRIVACY_NOTICE_VERSION } from "../../lib/legal/constants.ts";
import { grantConsentSchema } from "../../lib/validation/consent.ts";

test("grantConsentSchema accepts adult with optional declined", () => {
  const parsed = grantConsentSchema.safeParse({
    noticeVersion: PRIVACY_NOTICE_VERSION,
    corePrivacy: true,
    optionalProductUpdates: false,
    ageBand: "adult",
  });
  assert.equal(parsed.success, true);
});

test("grantConsentSchema rejects corePrivacy false", () => {
  const parsed = grantConsentSchema.safeParse({
    noticeVersion: PRIVACY_NOTICE_VERSION,
    corePrivacy: false,
    optionalProductUpdates: true,
    ageBand: "adult",
  });
  assert.equal(parsed.success, false);
});

test("grantConsentSchema accepts under18 with guardianAttested", () => {
  const parsed = grantConsentSchema.safeParse({
    noticeVersion: PRIVACY_NOTICE_VERSION,
    corePrivacy: true,
    optionalProductUpdates: false,
    ageBand: "under18",
    guardianAttested: true,
  });
  assert.equal(parsed.success, true);
});
