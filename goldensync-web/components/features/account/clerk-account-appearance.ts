/**
 * WHAT: Clerk UserProfile glass theme for /account (tokens only).
 * HOW: Maps appearance.variables + elements to globals.css CSS vars.
 * SCREEN: Account settings chrome (navbar, cards, inputs).
 * KEEP: No hardcoded brand hex — use semantic vars.
 * RISK: Low — visual only; Clerk element keys may shift by version.
 */

/** Shared glass appearance for the Account UserProfile shell. */
export const gsClerkAccountAppearance = {
  variables: {
    colorPrimary: "var(--accent-primary)",
    colorDanger: "var(--status-error)",
    colorBackground: "transparent",
    colorForeground: "var(--text-primary)",
    colorMutedForeground: "var(--text-muted)",
    colorNeutral: "var(--border-default)",
    colorInput: "var(--glass-input-bg)",
    colorInputForeground: "var(--text-primary)",
    borderRadius: "0.5rem",
  },
  elements: {
    rootBox: "w-full! max-w-none!",
    cardBox:
      "w-full! max-w-none! shadow-none! border-0! bg-transparent!",
    card: "w-full! max-w-none! shadow-none! border-0! bg-transparent!",
    scrollBox: "w-full! bg-transparent!",
    pageScrollBox: "w-full! p-0! sm:p-space-2! bg-transparent!",
    page: "w-full! gap-space-4!",
    navbar: "border-0! bg-transparent! shadow-none!",
    navbarButton:
      "text-text-secondary! hover:text-text-primary! data-[active=true]:text-accent-primary!",
    navbarButtonIcon: "text-current!",
    headerTitle: "hidden!",
    headerSubtitle: "hidden!",
    profileSection:
      "border-0! border-b! border-border-subtle! bg-transparent! shadow-none! px-0! py-space-4! rounded-none!",
    profileSectionTitleText: "text-text-primary!",
    profileSectionContent: "text-text-secondary!",
    formFieldInput:
      "bg-[var(--glass-input-bg)]! border-[var(--glass-input-border)]! text-text-primary!",
    formButtonPrimary:
      "bg-accent-primary! text-white! border border-white/30!",
    badge: "bg-accent-primary/20! text-accent-primary!",
    menuButton: "text-text-secondary!",
    accordionTriggerButton: "text-text-primary!",
  },
} as const;
