"use client";

// WHAT: Install / Add to Home Screen / open-in-browser banner for auth pages.
// HOW: usePwaInstall; dismiss stored in localStorage for 7 days.
// SCREEN: Sign-in and sign-up — centered floating overlay. KEEP: Glass + brand tokens. RISK: Low.

import { Share } from "lucide-react";
import * as React from "react";

import { Button } from "@/components/core/button";
import { usePwaInstall } from "@/hooks/use-pwa-install";
import { cn } from "@/lib/utils";

const DISMISS_KEY = "gs-install-banner-dismissed-until";
const DISMISS_MS = 7 * 24 * 60 * 60 * 1000;

function isDismissed(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const raw = window.localStorage.getItem(DISMISS_KEY);
    if (!raw) return false;
    const until = Number(raw);
    return Number.isFinite(until) && Date.now() < until;
  } catch {
    return false;
  }
}

function dismissForWeek() {
  try {
    window.localStorage.setItem(
      DISMISS_KEY,
      String(Date.now() + DISMISS_MS),
    );
  } catch {
    /* private mode */
  }
}

function isAndroidUa(): boolean {
  return typeof navigator !== "undefined" && /Android/i.test(navigator.userAgent);
}

/** Auth-page install prompt — Chromium Install, iOS steps, or in-app browser escape. */
export function InstallBanner({ className }: { className?: string }) {
  const { canInstall, isInstalled, isIOS, isInAppBrowser, promptInstall } =
    usePwaInstall();
  const [hidden, setHidden] = React.useState(true);
  const [copied, setCopied] = React.useState(false);

  React.useEffect(() => {
    setHidden(isDismissed());
  }, []);

  if (hidden || isInstalled) return null;

  const mode: "inapp" | "install" | "ios" | null = isInAppBrowser
    ? "inapp"
    : canInstall
      ? "install"
      : isIOS
        ? "ios"
        : null;
  if (!mode) return null;

  function onDismiss() {
    dismissForWeek();
    setHidden(true);
  }

  async function copyLink() {
    const url = window.location.href;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
      } else {
        const ta = document.createElement("textarea");
        ta.value = url;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.left = "-9999px";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div
      className="gs-overlay-backdrop fixed inset-0 z-[120] flex items-center justify-center overflow-y-auto p-space-4"
      role="dialog"
      aria-modal="true"
      aria-label="Install GoldenSync"
    >
      <div
        className={cn(
          "gs-glass gs-glass-overlay gs-overlay-in relative w-full max-w-sm rounded-[24px] px-space-5 py-space-5 shadow-[0_24px_64px_rgba(0,0,0,0.52)]",
          className,
        )}
      >
        {mode === "install" ? (
          <div className="flex flex-col items-center gap-space-5 text-center">
            <p className="text-body-sm text-text-primary">
              Install GoldenSync for quick access and offline use
            </p>
            <div className="flex w-full flex-col gap-space-3 sm:flex-row sm:justify-center">
              <Button
                variant="Primary"
                size="md"
                className="w-full sm:w-auto sm:min-w-28"
                onClick={() => {
                  void promptInstall();
                }}
              >
                Install
              </Button>
              <Button
                variant="Secondary"
                size="md"
                className="w-full sm:w-auto sm:min-w-28"
                onClick={onDismiss}
              >
                Skip
              </Button>
            </div>
          </div>
        ) : null}

        {mode === "ios" ? (
          <div className="flex flex-col items-center gap-space-4 text-center">
            <p className="text-body-sm text-text-primary">
              Tap the Share icon, then &ldquo;Add to Home Screen&rdquo;
            </p>
            <p className="flex items-center justify-center gap-2 text-caption text-text-secondary">
              <Share className="size-4 shrink-0 text-brand-gold" aria-hidden />
              Safari toolbar → Share → Add to Home Screen
            </p>
            <Button
              variant="Secondary"
              size="md"
              className="w-full sm:w-auto sm:min-w-28"
              onClick={onDismiss}
            >
              Skip
            </Button>
          </div>
        ) : null}

        {mode === "inapp" ? (
          <div className="flex flex-col items-center gap-space-4 text-center">
            <p className="text-body-sm text-text-primary">
              To install GoldenSync, open this page in your browser
            </p>
            <p className="text-caption text-text-secondary">
              {isAndroidUa()
                ? "Android: tap ⋮ → Open in Chrome"
                : "iPhone: tap ••• or Share → Open in Safari"}
            </p>
            <div className="flex w-full flex-col gap-space-3 sm:flex-row sm:justify-center">
              <Button
                variant="Primary"
                size="md"
                className="w-full sm:w-auto sm:min-w-28"
                onClick={() => {
                  void copyLink();
                }}
              >
                {copied ? "Copied!" : "Copy link"}
              </Button>
              <Button
                variant="Secondary"
                size="md"
                className="w-full sm:w-auto sm:min-w-28"
                onClick={onDismiss}
              >
                Skip
              </Button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
