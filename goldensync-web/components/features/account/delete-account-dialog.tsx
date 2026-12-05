"use client";

/**
 * WHAT: Thin re-export — inline delete lives in DangerZoneSection.
 * SCREEN: /account → Danger zone (no modal step).
 * KEEP: deleteAccount API unchanged.
 * RISK: Low — dialog kept only for import compatibility.
 */

export {
  DangerZoneSection as DeleteAccountDialog,
  type DangerZoneSectionProps as DeleteAccountDialogProps,
} from "@/components/features/account/danger-zone-section";
