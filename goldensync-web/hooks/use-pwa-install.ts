"use client";

// WHAT: Shared PWA install detection for sign-in banner + in-app Install chip.
// HOW: One module-level beforeinstallprompt listener; hooks subscribe to shared state.
// SCREEN: Sign-in / sign-up InstallBanner; optional app chrome. RISK: Low.

import * as React from "react";

export type PwaInstallState = {
  canInstall: boolean;
  isInstalled: boolean;
  isIOS: boolean;
  isInAppBrowser: boolean;
  promptInstall: () => Promise<"accepted" | "dismissed" | "unavailable">;
};

type SharedInstall = {
  deferred: BeforeInstallPromptEvent | null;
  installed: boolean;
};

const shared: SharedInstall = { deferred: null, installed: false };
const subscribers = new Set<() => void>();
let listenersBound = false;

function notify() {
  for (const fn of subscribers) fn();
}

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
  if (/Android/.test(ua) && /; wv\)/.test(ua)) return true;
  return false;
}

function ensureInstallListeners() {
  if (typeof window === "undefined" || listenersBound) return;
  listenersBound = true;
  shared.installed = readIsInstalled();

  window.addEventListener("beforeinstallprompt", (e: BeforeInstallPromptEvent) => {
    e.preventDefault();
    shared.deferred = e;
    notify();
  });
  window.addEventListener("appinstalled", () => {
    shared.installed = true;
    shared.deferred = null;
    notify();
  });
}

/** Hook: installability + platform flags for the install banner. */
export function usePwaInstall(): PwaInstallState {
  const [, bump] = React.useState(0);
  const [isIOS, setIsIOS] = React.useState(false);
  const [isInAppBrowser, setIsInAppBrowser] = React.useState(false);

  React.useEffect(() => {
    ensureInstallListeners();
    setIsIOS(readIsIOSSafari());
    setIsInAppBrowser(readIsInAppBrowser());
    const onChange = () => bump((n) => n + 1);
    subscribers.add(onChange);
    return () => {
      subscribers.delete(onChange);
    };
  }, []);

  const promptInstall = React.useCallback(async () => {
    if (!shared.deferred) return "unavailable" as const;
    const event = shared.deferred;
    await event.prompt();
    const choice = await event.userChoice;
    shared.deferred = null;
    if (choice.outcome === "accepted") shared.installed = true;
    notify();
    return choice.outcome;
  }, []);

  return {
    canInstall:
      Boolean(shared.deferred) && !shared.installed && !isInAppBrowser,
    isInstalled: shared.installed,
    isIOS,
    isInAppBrowser,
    promptInstall,
  };
}
