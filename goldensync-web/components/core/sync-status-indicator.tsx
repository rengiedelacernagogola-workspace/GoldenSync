"use client";

// WHAT: Sync chip — Synced / Syncing / Offline / Sync failed (retry).
// HOW: Reads SyncStatusProvider; Retry only when failed. SCREEN: Account page. RISK: Low.

import { Cloud, CloudOff, Loader2, RefreshCw } from "lucide-react";

import { Button } from "@/components/core/button";
import {
  syncStatusLabel,
  useSyncStatus,
} from "@/lib/offline/sync-status";
import { cn } from "@/lib/utils";

/** Compact sync status for the Account page. */
export function SyncStatusIndicator({
  className,
  showLabel = false,
}: {
  className?: string;
  /** When true, always show the status text (Account page). */
  showLabel?: boolean;
}) {
  const { kind, pending, lastError, retry } = useSyncStatus();
  const label = syncStatusLabel(kind, pending);

  const icon =
    kind === "offline" ? (
      <CloudOff className="size-4" aria-hidden />
    ) : kind === "syncing" ? (
      <Loader2 className="size-4 animate-spin" aria-hidden />
    ) : kind === "failed" ? (
      <RefreshCw className="size-4" aria-hidden />
    ) : (
      <Cloud className="size-4" aria-hidden />
    );

  const tone =
    kind === "failed"
      ? "text-status-error"
      : kind === "offline"
        ? "text-status-warning"
        : kind === "syncing"
          ? "text-text-secondary"
          : "text-status-success";

  if (kind === "failed") {
    return (
      <Button
        variant="IconOnly"
        size="md"
        aria-label={`Sync failed${lastError ? `: ${lastError}` : ""}. Retry`}
        title={lastError ? `Sync failed: ${lastError}` : "Sync failed — retry"}
        onClick={retry}
        className={cn("gs-float-btn shrink-0", tone, className)}
      >
        <RefreshCw className="size-5" strokeWidth={2} />
      </Button>
    );
  }

  return (
    <span
      data-slot="gs-sync-status"
      title={label}
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-[12px] px-2 py-1 text-caption",
        tone,
        className,
      )}
      aria-live="polite"
    >
      {icon}
      <span className={showLabel ? "inline" : "hidden sm:inline"}>{label}</span>
    </span>
  );
}
