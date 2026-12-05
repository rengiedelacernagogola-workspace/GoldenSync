// WHAT: Thin client for contribution heatmap + history APIs.
// SCREEN: ContributionGraph on /attendance. RISK: Low.

import { apiFetch } from "@/lib/api/client";
import type { ActivityDto } from "@/lib/api/activity";

/** GET /api/contributions/history?from=&to=&timezone= */
export function fetchContributionHistory(params: {
  from: string;
  to: string;
  timezone: string;
}) {
  const qs = new URLSearchParams({
    from: params.from,
    to: params.to,
    timezone: params.timezone,
  });
  return apiFetch<{ data: ActivityDto[] }>(
    `/api/contributions/history?${qs.toString()}`,
  );
}
