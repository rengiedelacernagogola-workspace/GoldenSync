/**
 * WHAT: Field-level checks for the shared form schemas used by the client forms.
 * HOW: Each case is valid, empty, too long, or out of range, with the message the user sees.
 */

import assert from "node:assert/strict";
import { test } from "node:test";

import { birthdaySchema } from "../../lib/validation/account.ts";
import { createManualChecklistSchema } from "../../lib/validation/manual-checklist.ts";
import { createPlanNoteSchema } from "../../lib/validation/plan-note.ts";
import { replacePlanSchema } from "../../lib/validation/plan.ts";
import { replaceOutcomesSchema } from "../../lib/validation/outcome.ts";
import { subjectBasicsSchema } from "../../lib/validation/subject.ts";

const basics = {
  courseCode: "CS101",
  title: "Intro to Computing",
  units: "3",
  prerequisite: "",
  effectivity: "",
};

function firstMessage(result: { success: boolean; error?: { issues: { message: string }[] } }) {
  return result.success ? null : result.error!.issues[0]!.message;
}

test("subject basics: valid values are accepted", () => {
  assert.equal(subjectBasicsSchema.safeParse(basics).success, true);
});

test("subject basics: blank units show a required message", () => {
  const r = subjectBasicsSchema.safeParse({ ...basics, units: "   " });
  assert.equal(firstMessage(r), "Units is required.");
});

test("subject basics: units 0 is rejected (text branch)", () => {
  const r = subjectBasicsSchema.safeParse({ ...basics, units: "0" });
  assert.equal(firstMessage(r), "Units must be a positive number, up to 30.");
});

test("subject basics: units 30 is accepted, 30.5 is rejected", () => {
  assert.equal(subjectBasicsSchema.safeParse({ ...basics, units: "30" }).success, true);
  assert.equal(
    firstMessage(subjectBasicsSchema.safeParse({ ...basics, units: "30.5" })),
    "Units must be a positive number, up to 30.",
  );
});

test("subject basics: blank code and title show their messages", () => {
  assert.equal(
    firstMessage(subjectBasicsSchema.safeParse({ ...basics, courseCode: " " })),
    "Subject code is required.",
  );
  assert.equal(
    firstMessage(subjectBasicsSchema.safeParse({ ...basics, title: "" })),
    "Title is required.",
  );
});

test("subject basics: title of 201 characters is rejected", () => {
  const r = subjectBasicsSchema.safeParse({ ...basics, title: "a".repeat(201) });
  assert.equal(firstMessage(r), "Title must be 200 characters or fewer.");
});

test("birthday: empty clears it (accepted)", () => {
  assert.equal(birthdaySchema.safeParse("").success, true);
});

test("birthday: a past date is accepted", () => {
  assert.equal(birthdaySchema.safeParse("2001-06-15").success, true);
});

test("birthday: a future date is rejected", () => {
  assert.equal(
    firstMessage(birthdaySchema.safeParse("2999-01-01")),
    "Birthday cannot be in the future.",
  );
});

test("birthday: a non-existent day (Feb 30) is rejected", () => {
  assert.equal(firstMessage(birthdaySchema.safeParse("2001-02-30")), "Use a valid date.");
});

test("birthday: wrong format is rejected", () => {
  assert.equal(firstMessage(birthdaySchema.safeParse("15/06/2001")), "Use a valid date.");
});

test("plan: week -1 and week 51 are rejected; week 0 is allowed", () => {
  const week = (n: number) => ({ weeks: [{ weekNumber: n, topic: "x" }] });
  assert.equal(
    firstMessage(replacePlanSchema.safeParse(week(-1))),
    "Each week needs a number from 0–50.",
  );
  assert.equal(
    firstMessage(replacePlanSchema.safeParse(week(51))),
    "Each week needs a number from 0–50.",
  );
  assert.equal(replacePlanSchema.safeParse(week(0)).success, true);
});

test("plan: topic of 501 characters is rejected", () => {
  const r = replacePlanSchema.safeParse({ weeks: [{ weekNumber: 1, topic: "t".repeat(501) }] });
  assert.equal(firstMessage(r), "Topic must be 500 characters or fewer.");
});

test("outcomes: a blank description is rejected", () => {
  const r = replaceOutcomesSchema.safeParse({
    outcomes: [{ kind: "CO", code: "CO1", description: "  ", position: 0 }],
  });
  assert.equal(firstMessage(r), "Each outcome needs a description.");
});

test("outcomes: 21 items is rejected", () => {
  const item = (i: number) => ({ kind: "CO", code: `CO${i}`, description: "d", position: i });
  const outcomes = Array.from({ length: 21 }, (_, i) => item(i));
  assert.equal(
    firstMessage(replaceOutcomesSchema.safeParse({ outcomes })),
    "You can save up to 20 outcomes in total.",
  );
});

test("notes: a blank body shows the required message", () => {
  const r = createPlanNoteSchema.safeParse({ title: "T", body: "" });
  assert.equal(firstMessage(r), "Title and body are required.");
});

test("notes: a title of 201 characters is rejected", () => {
  const r = createPlanNoteSchema.safeParse({ title: "x".repeat(201), body: "b" });
  assert.equal(firstMessage(r), "Title must be 200 characters or fewer.");
});

test("checklist: a blank title is rejected", () => {
  const r = createManualChecklistSchema.safeParse({ title: "   ", detail: "", dueDate: null });
  assert.equal(firstMessage(r), "Checklist item title is required.");
});

test("checklist: a due date that is not YYYY-MM-DD is rejected", () => {
  const r = createManualChecklistSchema.safeParse({ title: "A", detail: "", dueDate: "12/31/2026" });
  assert.equal(r.success, false);
});
