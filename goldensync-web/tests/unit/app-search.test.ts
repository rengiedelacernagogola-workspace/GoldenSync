/**
 * WHAT: Unit tests for command-palette search helpers.
 * Run: npm run test:unit -- tests/unit/app-search.test.ts
 */

import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  buildNavHits,
  filterSearchHits,
  matchesQuery,
  type SearchHit,
} from "../../lib/domain/app-search.ts";

const hits: SearchHit[] = [
  {
    id: "s1",
    kind: "subject",
    label: "ITE 14",
    detail: "Integrative Programming",
    href: "/subjects/1/overview",
    haystack: "ITE 14 Integrative Programming",
  },
  {
    id: "p1",
    kind: "plan",
    label: "ITE 14 · Week 2",
    detail: "Secure sessions",
    href: "/subjects/1/checklist-plan",
    haystack: "ITE 14 week 2 Secure sessions",
  },
  {
    id: "n1",
    kind: "note",
    label: "Lab tip",
    detail: "Week 1",
    href: "/notes",
    haystack: "Lab tip Week 1 Bring laptop",
  },
];

describe("matchesQuery", () => {
  it("requires all tokens", () => {
    assert.equal(matchesQuery("ITE 14 Integrative", "ite 14"), true);
    assert.equal(matchesQuery("ITE 14 Integrative", "secure"), false);
  });
});

describe("filterSearchHits", () => {
  it("filters by query", () => {
    const found = filterSearchHits(hits, "secure");
    assert.equal(found.length, 1);
    assert.equal(found[0]?.id, "p1");
  });

  it("returns nav/subject defaults when query empty", () => {
    const withNav = [
      ...buildNavHits("abc"),
      ...hits,
    ];
    const found = filterSearchHits(withNav, "");
    assert.ok(found.every((h) => h.kind === "nav" || h.kind === "subject"));
  });
});
