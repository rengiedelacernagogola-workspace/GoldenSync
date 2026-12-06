/**
 * WHAT: Shared dismiss state for the centered in-app Install chip.
 * HOW: localStorage timestamp; Skip hides chip for DISMISS_MS (7 days).
 * KEEP: Account Install control ignores this — always available when installable.
 * RISK: Low.
 */

export const PWA_INSTALL_CHIP_DISMISS_KEY = "gs-pwa-install-chip-dismissed-until";
export const PWA_INSTALL_CHIP_DISMISS_MS = 7 * 24 * 60 * 60 * 1000;

/** True while Skip dismissal window is still active. */
export function isPwaInstallChipDismissed(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const raw = window.localStorage.getItem(PWA_INSTALL_CHIP_DISMISS_KEY);
    if (!raw) return false;
    const until = Number(raw);
    return Number.isFinite(until) && Date.now() < until;
  } catch {
    return false;
  }
}

/** Hide the floating Install chip for one week. */
export function dismissPwaInstallChipForWeek(): void {
  try {
    window.localStorage.setItem(
      PWA_INSTALL_CHIP_DISMISS_KEY,
      String(Date.now() + PWA_INSTALL_CHIP_DISMISS_MS),
    );
  } catch {
    /* private mode */
  }
}
