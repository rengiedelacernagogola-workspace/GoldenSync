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
    /* WHAT: Solid tint so Clerk mobile nav drawer (makeSolid) is opaque, not see-through. RISK: Low */
    colorBackground: "var(--glass-bg-fallback)",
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
    /* WHAT: Tinted nav rail / mobile drawer — readable over profile content. RISK: Low */
    navbar:
      "relative! border! border-white/15! bg-[var(--glass-bg-fallback)]! shadow-[0_12px_40px_rgba(0,0,0,0.45)]!",
    navbarButtons: "flex! flex-col! gap-1! mt-space-3!",
    navbarButton:
      "w-full! justify-start! rounded-lg! px-3! py-2.5! text-text-secondary! hover:bg-white/10! hover:text-text-primary! data-[active=true]:bg-white/12! data-[active=true]:text-accent-primary!",
    navbarButtonIcon: "text-current! opacity-90!",
    navbarButtonText: "text-current!",
    navbarMobileMenuRow:
      "flex! items-center! rounded-lg! border! border-white/12! bg-white/8! px-2! py-2!",
    navbarMobileMenuButton:
      "text-text-primary! gap-2! hover:bg-white/10!",
    navbarMobileMenuButtonIcon: "text-current!",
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
