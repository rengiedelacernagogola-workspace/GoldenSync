/**
 * WHAT: Validates facultyInputSchema — instructor name rule and hours/title limits.
 */

import assert from "node:assert/strict";
import { test } from "node:test";

import { facultyInputSchema, patchSubjectSchema } from "../../lib/validation/subject.ts";

const base = {
  title: "Mr",
  college: "Sample College",
  consultation: "Mon 10:00",
  estimatedContactHours: 12,
};

test("name with letters, spaces, dot, apostrophe, hyphen is accepted", () => {
  const parsed = facultyInputSchema.safeParse({ ...base, name: "Maria Santos-O'Neil Jr." });
  assert.equal(parsed.success, true);
});

test("name with accented letters (n-tilde) is accepted", () => {
  const parsed = facultyInputSchema.safeParse({ ...base, name: "Peña Ramírez" });
  assert.equal(parsed.success, true);
});

test("empty name is accepted (optional field)", () => {
  const parsed = facultyInputSchema.safeParse({ ...base, name: "" });
  assert.equal(parsed.success, true);
});

test("name with digits is rejected", () => {
  const parsed = facultyInputSchema.safeParse({ ...base, name: "Juan 2" });
  assert.equal(parsed.success, false);
});

test("name starting with a symbol is rejected", () => {
  const parsed = facultyInputSchema.safeParse({ ...base, name: "-Juan" });
  assert.equal(parsed.success, false);
});

test("title other than Mr, Ms, or empty is rejected", () => {
  const parsed = facultyInputSchema.safeParse({ ...base, name: "Juan", title: "Dr" });
  assert.equal(parsed.success, false);
});

test("negative contact hours are rejected", () => {
  const parsed = facultyInputSchema.safeParse({ ...base, name: "Juan", estimatedContactHours: -1 });
  assert.equal(parsed.success, false);
});

test("null contact hours are accepted", () => {
  const parsed = facultyInputSchema.safeParse({ ...base, name: "Juan", estimatedContactHours: null });
  assert.equal(parsed.success, true);
});

test("patch with a valid faculty object is accepted", () => {
  const parsed = patchSubjectSchema.safeParse({ faculty: { ...base, name: "Juan Dela Cruz" } });
  assert.equal(parsed.success, true);
});

test("patch with a faculty name containing digits is rejected", () => {
  const parsed = patchSubjectSchema.safeParse({ faculty: { ...base, name: "Juan 2" } });
  assert.equal(parsed.success, false);
});
