// WHAT: Turns a Zod error into a map of field name → first message, for showing errors under inputs.
// HOW: Keys are the issue path joined with "." (e.g. "faculty.name"). The first issue per key wins.
// SCREEN: Used by client forms that run the shared lib/validation schemas on submit and on blur.
// EDIT: Keep the key format in sync with the field names each form passes to FormField.
// KEEP: Pure function, no React, safe to import on client and server.
// RISK: Low

import type { ZodError } from "zod";

export function zodFieldErrors(error: ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.map(String).join(".");
    if (!(key in out)) out[key] = issue.message;
  }
  return out;
}
