import "server-only";

/**
 * WHAT: Delete Vercel Blob syllabus PDFs under ingest/{userId}/ on account wipe.
 * HOW: Lists blobs with prefix, deletes each; returns counts (failures do not throw).
 * KEEP: Path prefix must match ingest-path policy.
 * RISK: High — irreversible file delete; call only from deleteAccount.
 */

import { del, list } from "@vercel/blob";

import { createLogger } from "@/lib/observability/logger";

/** Delete all blobs for a local user id. Safe no-op when token missing. */
export async function deleteUserIngestBlobs(userId: string): Promise<{
  attempted: number;
  deleted: number;
  errors: number;
}> {
  const log = createLogger(`blob-cleanup-${userId}`);
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    log.warn("blob_cleanup_skipped", { reason: "no_token" });
    return { attempted: 0, deleted: 0, errors: 0 };
  }

  const prefix = `ingest/${userId}/`;
  let attempted = 0;
  let deleted = 0;
  let errors = 0;
  let cursor: string | undefined;

  try {
    do {
      const page = await list({ prefix, cursor, limit: 100 });
      for (const blob of page.blobs) {
        attempted += 1;
        try {
          await del(blob.url);
          deleted += 1;
        } catch (err) {
          errors += 1;
          log.warn("blob_delete_failed", {
            pathname: blob.pathname,
            err: err instanceof Error ? err.message : String(err),
          });
        }
      }
      cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor);
  } catch (err) {
    errors += 1;
    log.warn("blob_list_failed", {
      err: err instanceof Error ? err.message : String(err),
    });
  }

  return { attempted, deleted, errors };
}
