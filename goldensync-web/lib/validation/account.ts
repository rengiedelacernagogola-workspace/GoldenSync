// WHAT: Validate delete-account confirmation (typed email match).
// HOW: deleteAccountSchema compares email string.
// SCREEN: Delete account danger zone.
// EDIT: When Clerk reverification lands, extend schema here.
// KEEP: Must match signed-in user email — step-up auth.
// RISK: High — authentication; typo in schema blocks legitimate deletes or worse.

/**
 * Zod schemas — account delete confirmation (step-up stub).
 */

import { z } from "zod";

export const deleteAccountSchema = z.object({
  /** Must match the signed-in account email (step-up until Clerk reverification). */
  confirmEmail: z.string().trim().email(),
});

export type DeleteAccountInput = z.infer<typeof deleteAccountSchema>;

// WHAT: Birthday as YYYY-MM-DD, or empty to clear it. Not in the future.
// HOW: Format check, then a real calendar date check, then a not-in-future check (local date).
// SCREEN: Account page, Birthday field (saved to Clerk unsafeMetadata on the client).
// EDIT: "Not in the future" is an assumption; no minimum year is set. ASSUMED.
// KEEP: Stored value format must stay YYYY-MM-DD.
// RISK: Low. Clerk metadata is client-writable, so this is only a client-side check.
function todayLocalIso(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function isRealCalendarDate(value: string): boolean {
  const [y, m, d] = value.split("-").map(Number);
  const dt = new Date(Date.UTC(y!, m! - 1, d!));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m! - 1 && dt.getUTCDate() === d;
}

export const birthdaySchema = z
  .string()
  .trim()
  .refine((v) => v === "" || /^\d{4}-\d{2}-\d{2}$/.test(v), {
    message: "Use a valid date.",
  })
  .refine((v) => v === "" || isRealCalendarDate(v), {
    message: "Use a valid date.",
  })
  .refine((v) => v === "" || v <= todayLocalIso(), {
    message: "Birthday cannot be in the future.",
  });
