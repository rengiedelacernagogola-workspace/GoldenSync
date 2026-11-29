/**
 * WHAT: Unit tests for Dashboard This-week strip pure helpers.
 * Run: npm run test:unit -- tests/unit/this-week-strip.test.ts
 */

import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  manilaTodayISO,
  summarizeNextClass,
  summarizeThisWeekPlan,
  type ScheduleRowForStrip,
} from "../../lib/domain/this-week-strip.ts";

const plan = [
  { weekNumber: 1, topic: "Intro" },
  { weekNumber: 2, topic: "Basics" },
];

describe("summarizeThisWeekPlan", () => {
  it("handles missing semester dates", () => {
    const s = summarizeThisWeekPlan({
      startDateISO: null,
      endDateISO: null,
      planWeeks: plan,
    });
    assert.match(s.headline, /No semester dates/i);
  });

  it("handles empty plan weeks", () => {
    const s = summarizeThisWeekPlan({
      startDateISO: "2026-08-10",
      endDateISO: "2026-12-12",
      planWeeks: [],
      subjectCode: "ITE 14",
    });
    assert.match(s.headline, /No study weeks/i);
    assert.match(s.detail ?? "", /ITE 14/);
  });

  it("shows NORMAL week topic", () => {
    const s = summarizeThisWeekPlan({
      startDateISO: "2026-08-10",
      endDateISO: "2026-12-12",
      planWeeks: plan,
      subjectCode: "ITE 14",
      todayISO: "2026-08-10",
    });
    assert.match(s.headline, /Week 1/);
    assert.equal(s.detail, "Intro");
  });

  it("respects skippedWeeks when classifying the study week", () => {
    const s = summarizeThisWeekPlan({
      startDateISO: "2026-08-10",
      endDateISO: "2026-12-12",
      planWeeks: plan,
      todayISO: "2026-08-10",
      skippedWeeks: [1],
    });
    assert.match(s.headline, /No class/i);
  });

  it("handles AFTER_END without crash", () => {
    const s = summarizeThisWeekPlan({
      startDateISO: "2026-08-10",
      endDateISO: "2026-12-12",
      planWeeks: plan,
      todayISO: "2026-12-20",
    });
    assert.match(s.headline, /ended/i);
  });
});

describe("summarizeNextClass", () => {
  const rows: ScheduleRowForStrip[] = [
    {
      id: "a",
      courseCode: "ITE 14",
      courseTitle: "Integrative",
      dayOfWeek: 1,
      startTime: "08:00",
      endTime: "09:00",
      location: "Lab 1",
      mode: "FACE_TO_FACE",
    },
    {
      id: "b",
      courseCode: "CSC 101",
      courseTitle: "Intro",
      dayOfWeek: 1,
      startTime: "10:00",
      endTime: "11:00",
      location: "",
      mode: "ONLINE",
    },
  ];

  it("handles empty schedule", () => {
    const s = summarizeNextClass([]);
    assert.match(s.headline, /No classes scheduled/i);
  });

  it("picks ongoing class on Monday morning", () => {
    // 2026-11-30 is a Monday; 08:30 Asia/Manila ≈ UTC+8 → 00:30 UTC
    const now = new Date("2026-11-30T00:30:00.000Z");
    const s = summarizeNextClass(rows, now);
    assert.match(s.headline, /Ongoing · ITE 14/);
  });

  it("picks next class after morning slot", () => {
    const now = new Date("2026-11-30T01:30:00.000Z"); // 09:30 Manila
    const s = summarizeNextClass(rows, now);
    assert.match(s.headline, /CSC 101/);
  });

  it("handles finished day", () => {
    const now = new Date("2026-11-30T04:00:00.000Z"); // 12:00 Manila
    const s = summarizeNextClass(rows, now);
    assert.match(s.headline, /finished/i);
  });
});

describe("manilaTodayISO", () => {
  it("returns YYYY-MM-DD", () => {
    const iso = manilaTodayISO(new Date("2026-11-30T00:00:00.000Z"));
    assert.match(iso, /^\d{4}-\d{2}-\d{2}$/);
  });
});
