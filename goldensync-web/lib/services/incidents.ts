import "server-only";

/**
 * WHAT: Insert-only security incident records for breach-process support.
 * HOW: createSecurityIncident writes SecurityIncident (+ optional AuditLog).
 * SCREEN: Ops / scripts — not a public UI in v1.
 * RISK: High — evidence preservation; never log passwords or tokens in metadata.
 */

import { db } from "@/lib/db";

export type CreateSecurityIncidentInput = {
  title: string;
  summary: string;
  status?: string;
  evidenceNote?: string | null;
  reportedAt?: Date | null;
  metadata?: Record<string, unknown> | null;
};

/** Create a security incident row (insert-only). */
export async function createSecurityIncident(
  input: CreateSecurityIncidentInput,
) {
  let result: {
    id: string;
    title: string;
    summary: string;
    status: string;
    createdAt: Date;
  };

  await db.transaction(async (tx) => {
    const row = await tx.orm.public.SecurityIncident.create({
      title: input.title.trim(),
      summary: input.summary.trim(),
      status: (input.status ?? "open").trim() || "open",
      evidenceNote: input.evidenceNote?.trim() || null,
      reportedAt: input.reportedAt ?? null,
      metadata: structuredClone(input.metadata ?? null) as never,
    });

    await tx.orm.public.AuditLog.create({
      userId: null,
      action: "security.incident",
      entity: "SecurityIncident",
      entityId: row.id,
      metadata: structuredClone({ status: row.status }) as never,
    });

    result = {
      id: row.id,
      title: row.title,
      summary: row.summary,
      status: row.status,
      createdAt: row.createdAt,
    };
  });

  return result!;
}
