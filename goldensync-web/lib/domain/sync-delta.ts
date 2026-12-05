// WHAT: Pure helpers for /api/sync delta — timestamp parse + "touched after since".
// HOW: Compare createdAt/updatedAt/deletedAt/archivedAt against sinceMs.
// KEEP: No I/O. RISK: Low.

/** Parse ISO / Date / number → epoch ms, or null if invalid. */
export function toEpochMs(value: unknown): number | null {
  if (value == null) return null;
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (value instanceof Date) {
    const ms = value.getTime();
    return Number.isFinite(ms) ? ms : null;
  }
  if (typeof value === "string" && value.trim()) {
    const ms = Date.parse(value);
    return Number.isFinite(ms) ? ms : null;
  }
  return null;
}

/**
 * True when any life-cycle timestamp is at/after sinceMs.
 * Inclusive so a row updated in the same ms as the previous serverTime cursor is not skipped.
 */
export function touchedAfter(
  row: {
    createdAt?: unknown;
    updatedAt?: unknown;
    deletedAt?: unknown;
    archivedAt?: unknown;
  },
  sinceMs: number,
): boolean {
  const stamps = [
    toEpochMs(row.updatedAt),
    toEpochMs(row.deletedAt),
    toEpochMs(row.archivedAt),
    toEpochMs(row.createdAt),
  ];
  if (sinceMs <= 0) return stamps.some((t) => t != null);
  return stamps.some((t) => t != null && t >= sinceMs);
}

/** Count whether a sync payload has any rows (for client invalidate). */
export function syncDeltaHasChanges(payload: {
  changed: Record<string, unknown[]>;
  deleted: Record<string, string[]>;
}): boolean {
  for (const rows of Object.values(payload.changed)) {
    if (rows.length > 0) return true;
  }
  for (const ids of Object.values(payload.deleted)) {
    if (ids.length > 0) return true;
  }
  return false;
}
