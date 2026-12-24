// FAMA-97 (D1362) AC 1 and 3: MA-45's calculation on the task book's sample, its contrasts and
// width cases (样例 MA-45, 对照用例, 宽度), each figure as the PO's recompute script
// (recompute-fama97.py) prints it. The whole-set rule is in unequal-life-projects-fields.test.ts.
import {
  calculateUnequalLifeProjects as calculate,
} from "@erp/core/contracts/unequal-life-projects";
import { describe, expect, it } from "vitest";
import {
  type ContrastName,
  column,
  contrast,
  figuresOf,
  sample,
  variant,
} from "../support/unequal-life-projects.ts";

const sampleA = ["2.4869", "11908.34", "4788.52", "2", "20855.25"];
const sampleB = ["4.3553", "14210.43", "3262.82", "1", "14210.43"];

describe("MA-45 sample", () => {
  it("shows both columns, the common period and the claims exactly as the task book", () => {
    expect(calculate(sample)).toEqual({
      status: "calculated",
      projectA: {
        annuityFactor: "2.4869",
        netPresentValue: "11908.34",
        equivalentAnnuity: "4788.52",
        commonPeriodValue: "20855.25",
        timesInvested: "2",
      },
      projectB: {
        annuityFactor: "4.3553",
        netPresentValue: "14210.43",
        equivalentAnnuity: "3262.82",
        commonPeriodValue: "14210.43",
        timesInvested: "1",
      },
      commonLife: "6",
      claims: { choice: "projectA", naive: "misleads" },
    });
  });

  it("repeats A once more over 6 years: 11,908.34 × (1 + 1.1⁻³), not × 2", () => {
    const { projectA } = figuresOf(sample);
    expect(projectA.commonPeriodValue).toBe("20855.25");
    expect(projectA.commonPeriodValue).not.toBe("23816.68");
  });

  it("accepts canonical variants of the same values: 100000, 0100000.00 and blanks", () => {
    const same = variant({ investmentA: " 0100000.00 ", lifeB: "06", discountRate: "10.0" });
    expect(calculate(same)).toEqual(calculate(sample));
  });
});

describe("MA-45 contrasts", () => {
  it.each([
    ["a", "6", sampleA, ["4.3553", "4210.43", "966.75", "1", "4210.43"], "projectA", "agrees"],
    ["b", "6", sampleA, ["4.3553", "34210.43", "7854.97", "1", "34210.43"], "projectB", "agrees"],
    ["c", "6", sampleB, sampleA, "projectB", "misleads"],
    [
      "d",
      "2",
      ["0.9091", "0.00", "0.00", "2", "0.00"],
      ["1.7355", "0.00", "0.00", "1", "0.00"],
      "tie",
      "agrees",
    ],
    [
      "e",
      "2",
      ["0.9091", "9090.91", "10000.00", "2", "17355.37"],
      ["1.7355", "17355.37", "10000.00", "1", "17355.37"],
      "tie",
      "misleads",
    ],
    [
      "f",
      "6",
      ["2.4869", "-8091.66", "-3253.78", "2", "-14171.04"],
      ["4.3553", "-5789.57", "-1329.33", "1", "-5789.57"],
      "neither",
      "agrees",
    ],
    [
      "g",
      "6",
      ["2.4869", "-3091.66", "-1243.20", "2", "-5414.47"],
      ["4.3553", "-4789.57", "-1099.72", "1", "-4789.57"],
      "neither",
      "misleads",
    ],
    ["h", "6", sampleA, ["4.3553", "0.00", "0.00", "1", "0.00"], "projectA", "agrees"],
    ["i", "6", ["2.4869", "-0.01", "0.00", "2", "-0.02"], sampleB, "projectB", "agrees"],
  ] as const)("%s: L %s, A %j, B %j, %s / %s", (name, life, a, b, choice, naive) => {
    const input = contrast(name as ContrastName);
    expect(figuresOf(input).commonLife).toBe(life);
    expect([column(input, "projectA"), column(input, "projectB")]).toEqual([a, b]);
    expect(figuresOf(input).claims).toEqual({ choice, naive });
  });

  it("h: B's net present value exactly zero is still acceptable: A, not neither", () => {
    expect(figuresOf(contrast("h")).claims.choice).toBe("projectA");
  });

  it("i: A's annuity shows 0.00 but is below zero, so B is chosen on exact values", () => {
    const { projectA, claims } = figuresOf(contrast("i"));
    expect([projectA.equivalentAnnuity, claims.choice]).toEqual(["0.00", "projectB"]);
  });

  it("e: equal annuities are a tie although the net present values differ", () => {
    const { projectA, projectB, claims } = figuresOf(contrast("e"));
    expect(projectA.equivalentAnnuity).toBe(projectB.equivalentAnnuity);
    expect(projectA.netPresentValue).not.toBe(projectB.netPresentValue);
    expect(claims).toEqual({ choice: "tie", naive: "misleads" });
  });
});

describe("MA-45 widths", () => {
  it("w: the longest common period, 380 years, 19 and 20 times", () => {
    const input = contrast("w");
    expect(figuresOf(input).commonLife).toBe("380");
    expect(column(input, "projectA")).toEqual([
      "18.0456",
      "180455529.47",
      "9999999.99",
      "19",
      "977202985.14",
    ]);
    expect(column(input, "projectB")).toEqual([
      "17.2260",
      "-9999999.82",
      "-580517.53",
      "20",
      "-56728345.90",
    ]);
    expect(figuresOf(input).claims).toEqual({ choice: "projectA", naive: "agrees" });
  });

  it("w″: B's value over the common period reaches 15 characters grouped", () => {
    const input = contrast("w2");
    expect(figuresOf(input).commonLife).toBe("11");
    expect(column(input, "projectA")).toEqual([
      "10.3676",
      "103676282.37",
      "9999999.99",
      "1",
      "103676282.37",
    ]);
    expect(column(input, "projectB")).toEqual([
      "0.9901",
      "-9999999.98",
      "-10099999.98",
      "11",
      "-104713045.10",
    ]);
  });

  it("w′: B's net present value shows 0.00 but is above zero, so B is chosen", () => {
    const input = contrast("wp");
    expect(column(input, "projectA")).toEqual([
      "0.6667",
      "-9999999.98",
      "-14999999.98",
      "2",
      "-16666666.64",
    ]);
    expect(column(input, "projectB")).toEqual(["1.1111", "0.00", "0.00", "1", "0.00"]);
    expect(figuresOf(input).claims).toEqual({ choice: "projectB", naive: "agrees" });
  });
});
