"use client";

// WHAT: After login — persist storage; optional Install chip when Chromium offers it.
// HOW: navigator.storage.persist(); usePwaInstall for prompt.
// SCREEN: Optional Install chip in app chrome when browser allows.
// KEEP: Only request persist when signed in. RISK: Low.

import { useAuth } from "@clerk/nextjs";
import * as React from "react";

import { Button } from "@/components/core/button";
import { usePwaInstall } from "@/hooks/use-pwa-install";

/** Persist IndexedDB/cache after login; show Install when the browser offers it. */
export function PwaBootstrap() {
  const { isSignedIn, isLoaded } = useAuth();
  const { canInstall, isInstalled, promptInstall } = usePwaInstall();

  React.useEffect(() => {
    if (!isLoaded || !isSignedIn) return;
    if (!("storage" in navigator) || !navigator.storage?.persist) return;
    void navigator.storage.persist().catch(() => {
      /* browsers may deny; cache still works without persist */
    });
  }, [isLoaded, isSignedIn]);

  if (!isSignedIn || isInstalled || !canInstall) return null;

  return (
    <div className="pointer-events-none fixed right-3 bottom-3 z-[80] sm:right-6 sm:bottom-6">
      <div className="pointer-events-auto gs-glass flex items-center gap-2 rounded-[16px] px-3 py-2 shadow-lg">
        <p className="text-caption text-text-secondary">Install GoldenSync</p>
        <Button
          variant="Secondary"
          size="sm"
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
