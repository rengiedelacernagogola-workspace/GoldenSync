import "server-only";

// WHAT: CRUD for the in-app activity/notification feed per user + contribution heatmap aggregates.
// HOW: server-only + Prisma; feed lists newest MAX_FEED; rows kept for contribution year retention.
// SCREEN: Activity bell / feed UI + ContributionGraph via API routes.
// EDIT: activityKind values must match validation/activity.ts.
// KEEP: purgeOldActivities retention (~400 days) so the calendar-year heatmap stays populated.
// RISK: High — database writes; always scope by userId.

/**
 * Activity feed — server-backed notifications (replaces gs-activity-log).
 * Retention: 400 days (calendar-year contribution graph + buffer); purge job elsewhere.
 */

import { db } from "@/lib/db";
import type { CreateActivityInput } from "@/lib/validation/activity";

export type ActivityDto = {
  id: string;
  kind: string;
  title: string;
  detail: string;
  entity: string | null;
  entityId: string | null;
  readAt: string | null;
  createdAt: string;
};

const MAX_FEED = 40;

function toIso(value: unknown): string | null {
  if (value == null) return null;
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "string") return value;
  return String(value);
}

function mapActivity(row: {
  id: string;
  kind: string;
  title: string;
  detail: string;
  entity: string | null;
  entityId: string | null;
  readAt: unknown;
  createdAt: unknown;
}): ActivityDto {
  return {
    id: row.id,
    kind: row.kind,
    title: row.title,
    detail: row.detail,
    entity: row.entity,
    entityId: row.entityId,
    readAt: toIso(row.readAt),
    createdAt: toIso(row.createdAt) ?? new Date(0).toISOString(),
  };
}

/**
 * WHAT: Loads the newest notification rows for one signed-in user.
 * HOW: Filter by userId → sort createdAt newest first → take only MAX_FEED (40) in SQL.
 * SCREEN: Bell / activity dropdown list.
 * EDIT: Change MAX_FEED above to show more or fewer rows.
 * RISK: High — always keep the userId filter.
 */
/** List recent activities for the signed-in user (newest first). */
export async function listActivities(userId: string): Promise<ActivityDto[]> {
  const rows = await db.orm.public.ActivityEvent.where({ userId })
    .orderBy((r) => r.createdAt.desc())
    .limit(MAX_FEED)
    .all();
  return rows.map(mapActivity);
}

/**
 * WHAT: Adds one activity/notification row (kept for contribution heatmap history).
 * HOW: Insert only — the bell feed still shows newest MAX_FEED via listActivities limit.
 * SCREEN: New row appears at the top of the bell list; heatmap day count increments.
 * RISK: High
 */
/** Create an activity event. Does not delete older rows (heatmap needs year history). */
export async function createActivity(
  userId: string,
  input: CreateActivityInput,
): Promise<ActivityDto> {
  const created = await db.orm.public.ActivityEvent.create({
    userId,
    kind: input.kind,
    title: input.title,
    detail: input.detail,
    entity: input.entity ?? null,
    entityId: input.entityId ?? null,
  });

  return mapActivity(created);
}

/** Mark all unread activities as read. */
export async function markActivitiesRead(
  userId: string,
): Promise<ActivityDto[]> {
  const rows = await db.orm.public.ActivityEvent.where({ userId }).all();
  const now = new Date();
  for (const row of rows) {
    if (row.readAt == null) {
      await db.orm.public.ActivityEvent.where({ id: row.id }).update({
        readAt: now,
      });
    }
  }
  return listActivities(userId);
}

/** Delete one owned activity; no-op if missing / not owned. Returns updated feed. */
export async function deleteActivity(
  userId: string,
  activityId: string,
): Promise<ActivityDto[]> {
  const row = await db.orm.public.ActivityEvent.where({
    id: activityId,
    userId,
  }).first();
  if (row) {
    await db.orm.public.ActivityEvent.where({ id: row.id }).delete();
  }
  return listActivities(userId);
}

/**
 * WHAT: Wipes this user’s whole activity feed in one database delete.
 * HOW: deleteAll where userId matches → then listActivities (empty).
 * SCREEN: Bell list becomes empty.
 * RISK: High
 */
/** Hard-delete all activities for the signed-in user. Returns empty feed. */
export async function clearActivities(
  userId: string,
): Promise<ActivityDto[]> {
  await db.orm.public.ActivityEvent.where({ userId }).deleteAll();
  return listActivities(userId);
}

/** Default retention for contribution calendar year + buffer. */
export const ACTIVITY_RETENTION_DAYS = 400;

/**
 * WHAT: Cron cleanup — removes everyone’s activities older than retentionDays.
 * HOW: One deleteAndCount where createdAt < cutoff (uses ActivityEvent_createdAt_idx).
 * SCREEN: Nothing for users; old rows simply stop existing.
 * EDIT: Default 400 days so Jan–Dec contribution heatmap stays populated.
 * KEEP: Cron-only — not a user API.
 * RISK: High
 *
 * Purge activities older than retentionDays (default 400).
 * Intended for cron / scheduled job — not a user route.
 */
export async function purgeOldActivities(
  retentionDays = ACTIVITY_RETENTION_DAYS,
): Promise<number> {
  const cutoff = new Date(Date.now() - retentionDays * 24 * 60 * 60 * 1000);
  return await db.orm.public.ActivityEvent.where((r) =>
    r.createdAt.lt(cutoff),
  ).deleteAndCount();
}

/** Format a Date as YYYY-MM-DD in an IANA timezone (falls back to UTC). */
function toDateKeyInTz(date: Date, timeZone: string): string {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

/** Load ActivityEvent rows whose local calendar day falls in [from, to] (YYYY-MM-DD). */
async function loadActivitiesInLocalRange(
  userId: string,
  from: string,
  to: string,
  timeZone: string,
) {
  // ±1 day UTC buffer so timezone edges are not missed, then filter by local date key.
  const rangeStart = new Date(`${from}T00:00:00.000Z`);
  rangeStart.setUTCDate(rangeStart.getUTCDate() - 1);
  const rangeEnd = new Date(`${to}T23:59:59.999Z`);
  rangeEnd.setUTCDate(rangeEnd.getUTCDate() + 1);

  const rows = await db.orm.public.ActivityEvent.where({ userId })
    .where((r) => r.createdAt.gte(rangeStart))
    .where((r) => r.createdAt.lte(rangeEnd))
    .orderBy((r) => r.createdAt.desc())
    .all();

  return rows.filter((row) => {
    const created =
      row.createdAt instanceof Date
        ? row.createdAt
        : new Date(String(row.createdAt));
    if (Number.isNaN(created.getTime())) return false;
    const key = toDateKeyInTz(created, timeZone);
    return key >= from && key <= to;
  });
}

/**
 * WHAT: Daily contribution counts from ActivityEvent for the heatmap.
 * HOW: Load events in a UTC window around from/to, bucket by calendar day in `timezone`.
 * SCREEN: ContributionGraph on /attendance.
 * KEEP: Zero days omitted from the returned map. RISK: High
 */
export async function getContributionHeatmap(
  userId: string,
  from: string,
  to: string,
  timeZone = "UTC",
): Promise<Record<string, number>> {
  const rows = await loadActivitiesInLocalRange(userId, from, to, timeZone);
  const counts: Record<string, number> = {};
  for (const row of rows) {
    const created =
      row.createdAt instanceof Date
        ? row.createdAt
        : new Date(String(row.createdAt));
    const key = toDateKeyInTz(created, timeZone);
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return counts;
}

/**
 * WHAT: Activity rows for the contribution information panel (15 / 30 / day filters).
 * HOW: Same local-day range filter as the heatmap; newest first; no feed MAX_FEED cap.
 * SCREEN: See Contribution Information dialog on the heatmap card.
 * RISK: High — always scope by userId.
 */
export async function listContributionActivities(
  userId: string,
  from: string,
  to: string,
  timeZone = "UTC",
): Promise<ActivityDto[]> {
  const rows = await loadActivitiesInLocalRange(userId, from, to, timeZone);
  return rows.map(mapActivity);
}
