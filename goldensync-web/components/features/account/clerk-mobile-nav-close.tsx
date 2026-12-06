"use client";

/**
 * WHAT: Tinted backdrop + top-right close (X) for Clerk’s mobile Account nav drawer.
 * HOW: MutationObserver finds absolute .cl-navbar; Escape dismisses (floating-ui useDismiss).
 * SCREEN: /account phone menu. RISK: Low — DOM hook only.
 */

import * as React from "react";

const CLOSE_ATTR = "data-gs-clerk-nav-close";
const BACKDROP_ATTR = "data-gs-clerk-nav-backdrop";

function isMobileNavDrawer(el: Element): el is HTMLElement {
  if (!(el instanceof HTMLElement)) return false;
  if (!el.className.toString().includes("cl-navbar")) return false;
  const pos = getComputedStyle(el).position;
  return pos === "absolute" || pos === "fixed";
}

function dismissDrawer(nav: HTMLElement) {
  const evt = {
    key: "Escape",
    code: "Escape",
    keyCode: 27,
    which: 27,
    bubbles: true,
    cancelable: true,
  } as const;
  nav.dispatchEvent(new KeyboardEvent("keydown", evt));
  document.dispatchEvent(new KeyboardEvent("keydown", evt));
}

function ensureCloseButton(nav: HTMLElement) {
  if (nav.querySelector(`[${CLOSE_ATTR}]`)) return;

  const btn = document.createElement("button");
  btn.type = "button";
  btn.setAttribute(CLOSE_ATTR, "");
  btn.setAttribute("aria-label", "Close menu");
  btn.title = "Close";
  btn.className =
    "absolute top-3 right-3 z-[2] inline-flex size-9 items-center justify-center rounded-[12px] border border-white/22 bg-white/10 text-white hover:bg-white/18";
  btn.innerHTML =
    '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>';
  btn.addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();
    dismissDrawer(nav);
  });

  nav.appendChild(btn);
}

function ensureBackdrop(nav: HTMLElement) {
  const host = nav.parentElement;
  if (!host) return;
  if (host.querySelector(`[${BACKDROP_ATTR}]`)) return;

  const backdrop = document.createElement("button");
  backdrop.type = "button";
  backdrop.setAttribute(BACKDROP_ATTR, "");
  backdrop.setAttribute("aria-label", "Close menu");
  backdrop.className =
    "absolute inset-0 z-0 border-0 bg-[color-mix(in_srgb,var(--bg-base)_72%,transparent)] backdrop-blur-[6px]";
  backdrop.addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();
    dismissDrawer(nav);
  });

  const prev = getComputedStyle(host).position;
  if (prev === "static") host.style.position = "relative";
  host.insertBefore(backdrop, nav);
  nav.style.zIndex = "1";
}

function cleanupOrphans(shell: Element) {
  shell.querySelectorAll(`[${BACKDROP_ATTR}]`).forEach((node) => {
    const host = node.parentElement;
    const stillOpen = host
      ? Array.from(host.querySelectorAll(".cl-navbar")).some(isMobileNavDrawer)
      : false;
    if (!stillOpen) node.remove();
  });
}

/** Mount once under the Clerk account shell. */
export function ClerkMobileNavClose() {
  React.useEffect(() => {
    const root = document.querySelector(
      '[data-slot="gs-clerk-account-shell"]',
    );
    if (!(root instanceof HTMLElement)) return;
    const shell: HTMLElement = root;

    function scan() {
      cleanupOrphans(shell);
      shell.querySelectorAll(".cl-navbar").forEach((node) => {
        if (!isMobileNavDrawer(node)) return;
        ensureBackdrop(node);
        ensureCloseButton(node);
      });
    }

    scan();
    const mo = new MutationObserver(() => scan());
    mo.observe(shell, { childList: true, subtree: true });
    return () => {
      mo.disconnect();
      shell
        .querySelectorAll(`[${BACKDROP_ATTR}], [${CLOSE_ATTR}]`)
        .forEach((n) => n.remove());
    };
  }, []);

  return null;
}
