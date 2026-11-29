/**
 * WHAT: Unit tests for in-app reminder composition.
 * Run: npm run test:unit -- tests/unit/in-app-reminders.test.ts
 */

import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  buildClassReminder,
  buildDueReminders,
  mergeReminders,
} from "../../lib/domain/in-app-reminders.ts";

describe("buildDueReminders", () => {
  it("skips done and far-future dues", () => {
    const items = buildDueReminders(
      [
        {
          id: "1",
          subjectId: "s1",
          courseCode: "ITE 14",
          title: "Lab report",
          dueDateISO: "2026-11-30",
          done: false,
        },
        {
          id: "2",
          subjectId: "s1",
          title: "Done task",
          dueDateISO: "2026-11-28",
          done: true,
        },
        {
          id: "3",
          subjectId: "s1",
          title: "Far",
          dueDateISO: "2027-06-01",
          done: false,
        },
      ],
      "2026-11-29",
      7,
    );
    assert.equal(items.length, 1);
    assert.equal(items[0]?.title, "Lab report");
  });
});

describe("buildClassReminder", () => {
  it("returns null when schedule empty", () => {
    assert.equal(buildClassReminder([]), null);
  });
});

describe("mergeReminders", () => {
  it("caps list length", () => {
    const dues = buildDueReminders(
      Array.from({ length: 20 }, (_, i) => ({
        id: String(i),
        subjectId: "s",
        title: `T${i}`,
        dueDateISO: "2026-11-29",
        done: false,
      })),
      "2026-11-29",
    );
    const merged = mergeReminders(dues, null, 5);
    assert.equal(merged.length, 5);
  });
});
