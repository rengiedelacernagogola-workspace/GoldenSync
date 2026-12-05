"use client";

// WHAT: After login — persist storage; capture install prompt for Install button.
// HOW: navigator.storage.persist(); beforeinstallprompt → deferred event.
// SCREEN: Optional Install chip in app chrome when browser allows.
// KEEP: Only request persist when signed in. RISK: Low.

import { useAuth } from "@clerk/nextjs";
import * as React from "react";

import { Button } from "@/components/core/button";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

/** Persist IndexedDB/cache after login; show Install when the browser offers it. */
export function PwaBootstrap() {
  const { isSignedIn, isLoaded } = useAuth();
  const [installEvent, setInstallEvent] =
    React.useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = React.useState(false);

  React.useEffect(() => {
    if (!isLoaded || !isSignedIn) return;
    if (!("storage" in navigator) || !navigator.storage?.persist) return;
    void navigator.storage.persist().catch(() => {
      /* browsers may deny; cache still works without persist */
    });
  }, [isLoaded, isSignedIn]);

  React.useEffect(() => {
    function onBeforeInstall(e: Event) {
      e.preventDefault();
      setInstallEvent(e as BeforeInstallPromptEvent);
    }
    function onInstalled() {
      setInstalled(true);
      setInstallEvent(null);
    }
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (installed || !installEvent || !isSignedIn) return null;

  return (
    <div className="pointer-events-none fixed right-3 bottom-3 z-[80] sm:right-6 sm:bottom-6">
      <div className="pointer-events-auto gs-glass flex items-center gap-2 rounded-[16px] px-3 py-2 shadow-lg">
        <p className="text-caption text-text-secondary">Install GoldenSync</p>
        <Button
          variant="Secondary"
          size="sm"
          onClick={() => {
            void (async () => {
              await installEvent.prompt();
              const choice = await installEvent.userChoice;
              if (choice.outcome === "accepted") setInstalled(true);
              setInstallEvent(null);
            })();
          }}
        >
          Install
        </Button>
      </div>
    </div>
  );
}
