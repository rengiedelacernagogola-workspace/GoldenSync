/**
 * WHAT: Unit tests for server streak day math.
 * Run: npm run test:unit -- tests/unit/streak.test.ts
 */

import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  calendarDayISO,
  dayISOFromStoredDate,
  effectiveStreakDays,
  nextStreakCounters,
  shiftCalendarDay,
  utcNoonFromDayISO,
} from "../../lib/domain/streak.ts";

describe("calendarDayISO Asia/Manila", () => {
  it("maps UTC evening to next Manila calendar day", () => {
    // 2026-12-04 20:00 UTC = 2026-12-05 04:00 Asia/Manila
    const d = new Date("2026-12-04T20:00:00.000Z");
    assert.equal(calendarDayISO(d, "Asia/Manila"), "2026-12-05");
  });
});

describe("shiftCalendarDay", () => {
  it("shifts by whole days", () => {
    assert.equal(shiftCalendarDay("2026-12-05", -1), "2026-12-04");
    assert.equal(shiftCalendarDay("2026-01-01", -1), "2025-12-31");
  });
});

describe("nextStreakCounters", () => {
  it("starts at 1 with no prior activity", () => {
    const next = nextStreakCounters(
      { currentStreak: 0, longestStreak: 0, lastActiveDate: null },
      "2026-12-05",
    );
    assert.equal(next.currentStreak, 1);
    assert.equal(next.longestStreak, 1);
    assert.equal(
      next.lastActiveDate?.toISOString(),
      utcNoonFromDayISO("2026-12-05").toISOString(),
    );
  });

  it("increments when yesterday was active", () => {
    const next = nextStreakCounters(
      {
        currentStreak: 3,
        longestStreak: 5,
        lastActiveDate: utcNoonFromDayISO("2026-12-04"),
      },
      "2026-12-05",
    );
    assert.equal(next.currentStreak, 4);
    assert.equal(next.longestStreak, 5);
  });

  it("resets to 1 after a gap", () => {
    const next = nextStreakCounters(
      {
        currentStreak: 7,
        longestStreak: 7,
        lastActiveDate: utcNoonFromDayISO("2026-12-01"),
      },
      "2026-12-05",
    );
    assert.equal(next.currentStreak, 1);
    assert.equal(next.longestStreak, 7);
  });

  it("updates longest when exceeded", () => {
    const next = nextStreakCounters(
      {
        currentStreak: 5,
        longestStreak: 5,
        lastActiveDate: utcNoonFromDayISO("2026-12-04"),
      },
      "2026-12-05",
    );
    assert.equal(next.currentStreak, 6);
    assert.equal(next.longestStreak, 6);
  });

  it("same-day keeps streak", () => {
    const next = nextStreakCounters(
      {
        currentStreak: 3,
        longestStreak: 3,
        lastActiveDate: utcNoonFromDayISO("2026-12-05"),
      },
      "2026-12-05",
    );
    assert.equal(next.currentStreak, 3);
    assert.equal(dayISOFromStoredDate(next.lastActiveDate!), "2026-12-05");
  });
});

describe("effectiveStreakDays", () => {
  it("returns 0 when last active was more than one day ago", () => {
    const now = new Date("2026-12-05T08:00:00.000Z");
    assert.equal(
      effectiveStreakDays(4, utcNoonFromDayISO("2026-12-02"), "UTC", now),
      0,
    );
  });

  it("returns current when last active was yesterday", () => {
    const now = new Date("2026-12-05T08:00:00.000Z");
    assert.equal(
      effectiveStreakDays(4, utcNoonFromDayISO("2026-12-04"), "UTC", now),
      4,
    );
  });
});
