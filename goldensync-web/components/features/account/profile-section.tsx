"use client";

/**
 * WHAT: Compatibility re-export — Account profile lives in ClerkAccountShell.
 * SCREEN: Prefer ClerkAccountShell on /account.
 * KEEP: BirthdayField + shell own the Profile UX now.
 * RISK: Low.
 */

export { BirthdayField as ProfileSection } from "@/components/features/account/birthday-field";
export { ClerkAccountShell } from "@/components/features/account/clerk-account-shell";
