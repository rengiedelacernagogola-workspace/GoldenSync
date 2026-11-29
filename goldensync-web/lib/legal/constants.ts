/**
 * WHAT: Legal / privacy constants shared by notice pages, consent API, and UI gates.
 * HOW: Bump PRIVACY_NOTICE_VERSION when the full notice materially changes (re-consent).
 * SCREEN: /privacy, consent gate, Account → Privacy.
 * KEEP: Placeholder strings stay marked until DPO fills real text — they block release.
 * RISK: High — version mismatches force re-consent for live users.
 */

/** Current privacy notice version stamped on consent records. */
export const PRIVACY_NOTICE_VERSION = "2026-11-29";

/** Personal Information Controller (independent app). */
export const PIC_NAME = "Rengie Gogola (GoldenSync)";

/**
 * DPO contact for the independent app (PIC/DPO: Rengie Gogola).
 * KEEP: Must be a mailbox you actually monitor for privacy requests and syllabus reports.
 */
export const DPO_DISPLAY_NAME = "GoldenSync — Rengie Gogola";
export const DPO_CONTACT_EMAIL = "rengiedelacernagogola@gmail.com";

/** NPC / complaints pointer (public agency). */
export const NPC_COMPLAINTS_URL = "https://privacy.gov.ph/";

/** Short independent-app disclaimer (not an official CSU system). */
export const INDEPENDENT_APP_DISCLAIMER =
  "GoldenSync is an independent student tool. It is not an official Caraga State University system and is not affiliated with or endorsed by CSU unless written approval says otherwise.";

/** Syllabus outdated / unofficial copy notice. */
export const SYLLABUS_OUTDATED_NOTICE =
  "Unofficial copy — this syllabus may be outdated. Confirm details with your instructor or the official course materials.";
