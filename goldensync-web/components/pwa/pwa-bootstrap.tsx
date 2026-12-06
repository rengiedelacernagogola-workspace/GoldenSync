"use client";

// WHAT: After login — persist storage; optional Install chip when Chromium offers it.
// HOW: navigator.storage.persist(); usePwaInstall for prompt; Skip dismisses for 7 days.
// SCREEN: Dead-center of the viewport (phone + desktop). Blurred glass pill.
// KEEP: Only request persist when signed in. Account → Install app remains after Skip.
// RISK: Low.

import { useAuth } from "@clerk/nextjs";
import * as React from "react";

import { Button } from "@/components/core/button";
import { usePwaInstall } from "@/hooks/use-pwa-install";
import {
  dismissPwaInstallChipForWeek,
  isPwaInstallChipDismissed,
} from "@/lib/pwa/install-chip-dismiss";
import { cn } from "@/lib/utils";

/** Persist IndexedDB/cache after login; show Install when the browser offers it. */
export function PwaBootstrap() {
  const { isSignedIn, isLoaded } = useAuth();
  const { canInstall, isInstalled, promptInstall } = usePwaInstall();
  const [hidden, setHidden] = React.useState(true);

  React.useEffect(() => {
    setHidden(isPwaInstallChipDismissed());
  }, []);

  React.useEffect(() => {
    if (!isLoaded || !isSignedIn) return;
    if (!("storage" in navigator) || !navigator.storage?.persist) return;
    void navigator.storage.persist().catch(() => {
      /* browsers may deny; cache still works without persist */
    });
  }, [isLoaded, isSignedIn]);

  if (!isSignedIn || isInstalled || !canInstall || hidden) return null;

  return (
    <div
      className={cn(
        /* WHAT: Dead-center — middle of viewport on all sides. RISK: Low */
        "pointer-events-none fixed inset-0 z-[80] flex items-center justify-center",
        "p-space-4",
      )}
    >
      <div
        className={cn(
          "pointer-events-auto gs-glass gs-glass-overlay flex max-w-[min(100%,22rem)] items-center gap-2",
          "rounded-full border border-white/15 px-3 py-2",
          "shadow-[0_10px_32px_rgba(0,0,0,0.5),0_0_0_1px_rgba(255,255,255,0.06)]",
          "![backdrop-filter:blur(22px)_saturate(160%)] ![-webkit-backdrop-filter:blur(22px)_saturate(160%)]",
        )}
        role="region"
        aria-label="Install GoldenSync"
      >
        <p className="min-w-0 flex-1 truncate text-caption text-text-secondary">
          Install GoldenSync
        </p>
        <Button
          variant="Ghost"
          size="sm"
          className="shrink-0"
          onClick={() => {
            dismissPwaInstallChipForWeek();
            setHidden(true);
          }}
        >
          Skip
        </Button>
        <Button
          variant="Secondary"
          size="sm"
          className="shrink-0"
          onClick={() => {
            void promptInstall();
          }}
        >
          Install
        </Button>
      </div>
    </div>
  );
}
