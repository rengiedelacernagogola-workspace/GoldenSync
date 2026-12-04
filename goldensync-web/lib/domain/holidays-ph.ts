// WHAT: Philippines national and special non-working holidays list + upcoming filter.
// HOW: Compares each holiday's ISO date against a reference date (YYYY-MM-DD) and computes days_away.
// SCREEN: Powers the Upcoming Holidays Banner on /attendance.
// EDIT: Add school-specific holidays or future years to PH_HOLIDAYS below.
// RISK: Low — pure data + date math, no database writes.

export type HolidayType = "national" | "school" | "special_non_working";

export interface HolidayItem {
  id: string;
  name: string;
  date: string; // YYYY-MM-DD
  type: HolidayType;
  is_recurring: boolean;
}

export interface UpcomingHolidayDto extends HolidayItem {
  days_away: number;
  falls_on_weekend: boolean;
}

// WHAT: Default 2026–2027 Philippines holidays.
// EDIT: Update dates when new proclamations are published. RISK: Low.
export const PH_HOLIDAYS: HolidayItem[] = [
  // 2026
  { id: "ph-2026-01-01", name: "New Year's Day", date: "2026-01-01", type: "national", is_recurring: true },
  { id: "ph-2026-02-25", name: "EDSA People Power Revolution", date: "2026-02-25", type: "special_non_working", is_recurring: true },
  { id: "ph-2026-04-02", name: "Maundy Thursday", date: "2026-04-02", type: "national", is_recurring: false },
  { id: "ph-2026-04-03", name: "Good Friday", date: "2026-04-03", type: "national", is_recurring: false },
  { id: "ph-2026-04-09", name: "Araw ng Kagitingan", date: "2026-04-09", type: "national", is_recurring: true },
  { id: "ph-2026-05-01", name: "Labor Day", date: "2026-05-01", type: "national", is_recurring: true },
  { id: "ph-2026-06-12", name: "Independence Day", date: "2026-06-12", type: "national", is_recurring: true },
  { id: "ph-2026-08-21", name: "Ninoy Aquino Day", date: "2026-08-21", type: "special_non_working", is_recurring: true },
  { id: "ph-2026-08-31", name: "National Heroes Day", date: "2026-08-31", type: "national", is_recurring: true },
  { id: "ph-2026-11-01", name: "All Saints' Day", date: "2026-11-01", type: "special_non_working", is_recurring: true },
  { id: "ph-2026-11-02", name: "All Souls' Day", date: "2026-11-02", type: "special_non_working", is_recurring: true },
  { id: "ph-2026-11-30", name: "Bonifacio Day", date: "2026-11-30", type: "national", is_recurring: true },
  { id: "ph-2026-12-08", name: "Feast of the Immaculate Conception", date: "2026-12-08", type: "special_non_working", is_recurring: true },
  { id: "ph-2026-12-24", name: "Christmas Eve", date: "2026-12-24", type: "special_non_working", is_recurring: true },
  { id: "ph-2026-12-25", name: "Christmas Day", date: "2026-12-25", type: "national", is_recurring: true },
  { id: "ph-2026-12-30", name: "Rizal Day", date: "2026-12-30", type: "national", is_recurring: true },
  { id: "ph-2026-12-31", name: "Last Day of the Year", date: "2026-12-31", type: "special_non_working", is_recurring: true },
  // 2027
  { id: "ph-2027-01-01", name: "New Year's Day", date: "2027-01-01", type: "national", is_recurring: true },
  { id: "ph-2027-02-25", name: "EDSA People Power Revolution", date: "2027-02-25", type: "special_non_working", is_recurring: true },
  { id: "ph-2027-03-25", name: "Maundy Thursday", date: "2027-03-25", type: "national", is_recurring: false },
  { id: "ph-2027-03-26", name: "Good Friday", date: "2027-03-26", type: "national", is_recurring: false },
  { id: "ph-2027-04-09", name: "Araw ng Kagitingan", date: "2027-04-09", type: "national", is_recurring: true },
  { id: "ph-2027-05-01", name: "Labor Day", date: "2027-05-01", type: "national", is_recurring: true },
  { id: "ph-2027-06-12", name: "Independence Day", date: "2027-06-12", type: "national", is_recurring: true },
  { id: "ph-2027-08-21", name: "Ninoy Aquino Day", date: "2027-08-21", type: "special_non_working", is_recurring: true },
  { id: "ph-2027-08-30", name: "National Heroes Day", date: "2027-08-30", type: "national", is_recurring: true },
  { id: "ph-2027-11-01", name: "All Saints' Day", date: "2027-11-01", type: "special_non_working", is_recurring: true },
  { id: "ph-2027-11-30", name: "Bonifacio Day", date: "2027-11-30", type: "national", is_recurring: true },
  { id: "ph-2027-12-08", name: "Feast of the Immaculate Conception", date: "2027-12-08", type: "special_non_working", is_recurring: true },
  { id: "ph-2027-12-25", name: "Christmas Day", date: "2027-12-25", type: "national", is_recurring: true },
  { id: "ph-2027-12-30", name: "Rizal Day", date: "2027-12-30", type: "national", is_recurring: true },
];

// WHAT: Parses YYYY-MM-DD into a UTC midnight Date so timezone offsets never shift the day.
// RISK: Low.
function parseIsoDateUtc(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, (m || 1) - 1, d || 1));
}

// WHAT: Formats today's local date as YYYY-MM-DD. RISK: Low.
export function todayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

// WHAT: Returns up to `limit` upcoming holidays within `windowDays` (default 90 days) from `fromIso`.
// HOW: Filters holidays >= fromIso and <= fromIso + windowDays, sorted soonest first.
// SCREEN: Upcoming Holidays Banner on /attendance. RISK: Low.
export function getUpcomingHolidays(options?: {
  from?: string;
  limit?: number;
  windowDays?: number;
}): UpcomingHolidayDto[] {
  const fromIso = options?.from || todayIsoDate();
  const limit = Math.min(Math.max(options?.limit ?? 5, 1), 10);
  const windowDays = options?.windowDays ?? 90;
  const fromDate = parseIsoDateUtc(fromIso);
  const msPerDay = 86_400_000;

  return PH_HOLIDAYS.map((h) => {
    const target = parseIsoDateUtc(h.date);
    const diffDays = Math.round((target.getTime() - fromDate.getTime()) / msPerDay);
    const dow = target.getUTCDay();
    return {
      ...h,
      days_away: diffDays,
      falls_on_weekend: dow === 0 || dow === 6,
    };
  })
    .filter((h) => h.days_away >= 0 && h.days_away <= windowDays)
    .sort((a, b) => a.days_away - b.days_away)
    .slice(0, limit);
}
