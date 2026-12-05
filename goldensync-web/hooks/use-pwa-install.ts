"use client";

// WHAT: Shared PWA install detection for sign-in banner + in-app Install chip.
// HOW: beforeinstallprompt / appinstalled + UA checks (iOS Safari, in-app browsers).
// SCREEN: Sign-in / sign-up InstallBanner; optional app chrome. RISK: Low.

import * as React from "react";

export type PwaInstallState = {
  canInstall: boolean;
  isInstalled: boolean;
  isIOS: boolean;
  isInAppBrowser: boolean;
  promptInstall: () => Promise<"accepted" | "dismissed" | "unavailable">;
};

function readIsInstalled(): boolean {
  if (typeof window === "undefined") return false;
  if (window.matchMedia("(display-mode: standalone)").matches) return true;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return nav.standalone === true;
}

function readIsIOSSafari(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent;
  const iOS =
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  if (!iOS) return false;
  // Safari only — exclude Chrome/Firefox/Edge on iOS.
  return /WebKit/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(ua);
}

function readIsInAppBrowser(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent;
  if (
    /FBAN|FBAV|FB_IAB|Messenger|Instagram|Line\/|TikTok|Twitter|Snapchat/i.test(
      ua,
    )
  ) {
    return true;
  }
  // Android WebView marker.
  if (/Android/.test(ua) && /; wv\)/.test(ua)) return true;
  return false;
}

/** Hook: installability + platform flags for the install banner. */
export function usePwaInstall(): PwaInstallState {
  const [deferred, setDeferred] =
    React.useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = React.useState(false);
  const [isIOS, setIsIOS] = React.useState(false);
  const [isInAppBrowser, setIsInAppBrowser] = React.useState(false);

  React.useEffect(() => {
    setIsInstalled(readIsInstalled());
    setIsIOS(readIsIOSSafari());
    setIsInAppBrowser(readIsInAppBrowser());

    function onBeforeInstall(e: BeforeInstallPromptEvent) {
      e.preventDefault();
      setDeferred(e);
    }
    function onInstalled() {
      setIsInstalled(true);
      setDeferred(null);
    }
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const promptInstall = React.useCallback(async () => {
    if (!deferred) return "unavailable" as const;
    await deferred.prompt();
    const choice = await deferred.userChoice;
    setDeferred(null);
    if (choice.outcome === "accepted") setIsInstalled(true);
    return choice.outcome;
  }, [deferred]);

  return {
    canInstall: Boolean(deferred) && !isInstalled && !isInAppBrowser,
    isInstalled,
    isIOS,
    isInAppBrowser,
    promptInstall,
  };
}
