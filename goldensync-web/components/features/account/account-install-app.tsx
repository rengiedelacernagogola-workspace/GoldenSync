"use client";

/**
 * WHAT: Compact Install control for Account header (beside sync).
 * HOW: usePwaInstall; green icon button when Chromium offers beforeinstallprompt.
 * SCREEN: /account header — icon-only on phone, icon+label on sm+. RISK: Low.
 */

import { Download } from "lucide-react";
import * as React from "react";

import { Button } from "@/components/core/button";
import { usePwaInstall } from "@/hooks/use-pwa-install";
import { cn } from "@/lib/utils";

/** Green Install control — compact beside sync. */
export function AccountInstallApp({ className }: { className?: string }) {
  const { canInstall, promptInstall } = usePwaInstall();
  const [busy, setBusy] = React.useState(false);

  if (!canInstall) return null;

  async function onInstall() {
    setBusy(true);
    try {
      await promptInstall();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Button
      data-slot="gs-account-install-app"
      variant="Primary"
      size="sm"
      disabled={busy}
      aria-label={busy ? "Installing GoldenSync" : "Install GoldenSync"}
      title="Install GoldenSync"
      onClick={() => void onInstall()}
      className={cn(
        "shrink-0 gap-1.5 px-2.5 sm:px-3.5",
        "size-9 min-h-9 min-w-9 p-0 sm:size-auto sm:min-h-9 sm:min-w-0 sm:px-3.5",
        className,
      )}
    >
      <Download className="size-4" strokeWidth={2} aria-hidden />
      <span className="hidden sm:inline">{busy ? "…" : "Install"}</span>
    </Button>
  );
}
