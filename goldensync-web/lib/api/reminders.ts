// WHAT: Client for GET /api/me/reminders (computed upcoming).
// SCREEN: Notifications menu.
// RISK: Low.

import { apiFetch } from "@/lib/api/client";
import type { ReminderItem } from "@/lib/domain/in-app-reminders";

export type { ReminderItem };

/** GET /api/me/reminders */
export function fetchReminders() {
  return apiFetch<ReminderItem[]>("/api/me/reminders");
}
