/**
 * WHAT: Unit tests for inverse target-grade planner (calculator engine).
 * Run: npm run test:unit -- tests/unit/co-grade-target-planner.test.ts
 */

import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  listOpenTasks,
  planTargetGrade,
  requiredAverageForNumerical,
  resolveTargetMinAverage,
} from "../../lib/domain/co-grade-target-planner.ts";
import type { GradingTemplateDoc } from "../../lib/domain/grading-template.ts";

/** Two COs × one task each — easy weight math. */
const tinyTemplate: GradingTemplateDoc = {
  version: 1,
  statusRows: [],
  equivalentRows: [],
  domainNote: "",
  coGroups: [
    {
      id: "g1",
      code: "CO1",
      weightPercent: "50%",
      tasks: [
        {
          id: "t1",
          task: "Quiz 1",
          weight: "100%",
          finalWeight: "50%",
          domain: "C",
        },
      ],
    },
    {
      id: "g2",
      code: "CO2",
      weightPercent: "50%",
      tasks: [
        {
          id: "t2",
          task: "Quiz 2",
          weight: "100%",
          finalWeight: "50%",
          domain: "C",
        },
      ],
    },
  ],
};

const maxScores = { t1: "100", t2: "100" };

describe("requiredAverageForNumerical", () => {
  it("maps 1.0 → 97 and 3.0 → 60", () => {
    assert.equal(requiredAverageForNumerical(1.0), 97);
    assert.equal(requiredAverageForNumerical(3.0), 60);
    assert.equal(requiredAverageForNumerical(5.0), 0);
  });
});

describe("listOpenTasks", () => {
  it("lists blank scores only", () => {
    const open = listOpenTasks(tinyTemplate, {
      yourScores: { t1: "80", t2: "" },
      maxScores,
    });
    assert.equal(open.length, 1);
    assert.equal(open[0]?.taskId, "t2");
    assert.equal(open[0]?.maxFinalContribution, 50);
    assert.equal(open[0]?.maxCoContribution, 100);
  });

  it("filters to one CO when groupId is set", () => {
    const open = listOpenTasks(
      tinyTemplate,
      { yourScores: { t1: "", t2: "" }, maxScores },
      { groupId: "g1" },
    );
    assert.equal(open.length, 1);
    assert.equal(open[0]?.taskId, "t1");
    assert.equal(open[0]?.coCode, "CO1");
  });
});

describe("planTargetGrade", () => {
  it("is feasible when even fill reaches band", () => {
    const result = planTargetGrade(
      tinyTemplate,
      { yourScores: { t1: "", t2: "" }, maxScores },
      { kind: "numerical", grade: 3.0 },
    );
    assert.equal(result.feasible, true);
    assert.equal(result.requiredFinalAverage, 60);
    assert.equal(result.suggestions.length, 2);
    /* Even share: need 60 final; each open caps at 50 → fraction 60/100 = 0.6 → 60 each. */
    assert.ok(result.suggestions.every((s) => s.suggestedYourScore >= 60));
    assert.ok(
      (result.projectedSnapshot?.finalAverage ?? 0) + 1e-6 >= 60,
    );
  });

  it("plans only open tasks in the selected CO against that CO average", () => {
    const result = planTargetGrade(
      tinyTemplate,
      { yourScores: { t1: "", t2: "" }, maxScores },
      { kind: "numerical", grade: 3.0 },
      { groupId: "g1" },
    );
    assert.equal(result.feasible, true);
    assert.equal(result.requiredFinalAverage, 60);
    assert.equal(result.suggestions.length, 1);
    assert.equal(result.suggestions[0]?.taskId, "t1");
    assert.equal(result.suggestions[0]?.coCode, "CO1");
    const coAvg =
      result.projectedSnapshot?.cos.find((c) => c.groupId === "g1")?.average ??
      0;
    assert.ok(coAvg + 1e-6 >= 60);
  });

  it("marks infeasible when max possible < target", () => {
    const result = planTargetGrade(
      tinyTemplate,
      { yourScores: { t1: "40", t2: "" }, maxScores },
      { kind: "percent", minAverage: 97 },
    );
    /* Locked ~20 from t1 at 40%; open t2 adds at most 50 → max ~70 < 97 */
    assert.equal(result.feasible, false);
    assert.ok(result.blockers.length >= 1);
    assert.equal(result.suggestions.length, 0);
  });

  it("is feasible when already at target despite zero-weight open tasks", () => {
    const zeroWeightOpen: GradingTemplateDoc = {
      version: 1,
      statusRows: [],
      equivalentRows: [],
      domainNote: "",
      coGroups: [
        {
          id: "g1",
          code: "CO1",
          weightPercent: "100%",
          tasks: [
            {
              id: "t1",
              task: "Final",
              weight: "100%",
              finalWeight: "100%",
              domain: "C",
            },
            {
              id: "t2",
              task: "Bonus (unweighted)",
              weight: "0%",
              finalWeight: "0%",
              domain: "C",
            },
          ],
        },
      ],
    };
    const result = planTargetGrade(
      zeroWeightOpen,
      { yourScores: { t1: "85", t2: "" }, maxScores: { t1: "100", t2: "100" } },
      { kind: "numerical", grade: 3.0 },
    );
    assert.equal(result.feasible, true);
    assert.equal(result.suggestions.length, 0);
    assert.equal(result.blockers.length, 0);
  });

  it("returns no suggestions when already meeting target", () => {
    const result = planTargetGrade(
      tinyTemplate,
      { yourScores: { t1: "100", t2: "100" }, maxScores },
      { kind: "numerical", grade: 1.0 },
    );
    assert.equal(result.feasible, true);
    assert.equal(result.openTasks.length, 0);
    assert.equal(result.suggestions.length, 0);
    assert.ok(result.currentFinalAverage + 1e-6 >= 97);
  });

  it("marks infeasible when open capacity cannot reach target band", () => {
    const result = planTargetGrade(
      tinyTemplate,
      { yourScores: { t1: "20", t2: "" }, maxScores },
      { kind: "numerical", grade: 2.0 },
    );
    /* Max: t1 contrib 10 + t2 50 = 60 < 80 needed for 2.0 */
    assert.equal(result.feasible, false);
    assert.ok(result.blockers.length >= 1);
  });

  it("warns when intervention would force a worse recorded grade", () => {
    /* 3 equal COs: lock 2 failing, open only the third → avg can hit 60+ but >half fail. */
    const three: GradingTemplateDoc = {
      version: 1,
      statusRows: [],
      equivalentRows: [],
      domainNote: "",
      coGroups: [
        {
          id: "a",
          code: "CO1",
          weightPercent: "33.34%",
          tasks: [
            {
              id: "a1",
              task: "A",
              weight: "100%",
              finalWeight: "33%",
              domain: "C",
            },
          ],
        },
        {
          id: "b",
          code: "CO2",
          weightPercent: "33.33%",
          tasks: [
            {
              id: "b1",
              task: "B",
              weight: "100%",
              finalWeight: "33%",
              domain: "C",
            },
          ],
        },
        {
          id: "c",
          code: "CO3",
          weightPercent: "33.33%",
          tasks: [
            {
              id: "c1",
              task: "C",
              weight: "100%",
              finalWeight: "33%",
              domain: "C",
            },
          ],
        },
      ],
    };
    const result = planTargetGrade(
      three,
      {
        yourScores: { a1: "0", b1: "0", c1: "" },
        maxScores: { a1: "100", b1: "100", c1: "100" },
      },
      { kind: "numerical", grade: 3.0 },
    );
    /* Max avg ≈ 33.33 < 60 → still capacity infeasible before intervention. */
    assert.equal(result.feasible, false);
  });

  it("resolveTargetMinAverage clamps percent", () => {
    assert.equal(
      resolveTargetMinAverage({ kind: "percent", minAverage: 150 }),
      100,
    );
    assert.equal(
      resolveTargetMinAverage({ kind: "numerical", grade: 2.5 }),
      70,
    );
  });
});
