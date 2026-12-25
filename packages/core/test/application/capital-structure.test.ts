// FAMA-99 (D1365) AC 1 and 3: MA-46's calculation on the task book's sample, its contrasts a–h,
// the boundary witnesses r, k and x3′ and the width cases w and w′ (样例 MA-46, 对照用例, 宽度),
// each figure as the PO's recompute script (recompute-fama99.py) prints it; and the textbook's
// fixed cases, which the page, the demo answer and the E2E tests read, against the calculation.
// The field and whole-set rules are in capital-structure-fields.test.ts.
import {
  calculateCapitalStructure as calculate,
  capitalStructureTiedPlans as tiedPlans,
} from "@erp/core/contracts/capital-structure";
import {
  type CapitalStructureContrast,
  ma46CapitalStructure as ma46,
  ma46Contrasts,
  ma46RuleBreaks,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { groupedDecimal } from "../../src/contracts/grouped-decimal.ts";
import {
  type ContrastName,
  contrast,
  figuresOf,
  rowsOf,
  sample,
  variant,
} from "../support/capital-structure.ts";

/** The sample's plans' rows, and case a's plans 2 and 3: Ks, S, V and WACC. */
const sample1 = ["10.80", "34722222.22", "34722222.22", "10.80"];
const sample2 = ["11.20", "28125000.00", "38125000.00", "9.84"];
const sample3 = ["13.20", "17045454.55", "37045454.55", "10.12"];
const steep2 = ["14.00", "22500000.00", "32500000.00", "11.54"];
const steep3 = ["16.00", "14062500.00", "34062500.00", "11.01"];

describe("MA-46 sample", () => {
  it("shows the three plans, the after-tax EBIT, the gain and the claims as the task book", () => {
    expect(calculate(sample)).toEqual({
      status: "calculated",
      plan1: {
        costOfEquity: "10.80",
        equityValue: "34722222.22",
        enterpriseValue: "34722222.22",
        weightedAverageCost: "10.80",
      },
      plan2: {
        costOfEquity: "11.20",
        equityValue: "28125000.00",
        enterpriseValue: "38125000.00",
        weightedAverageCost: "9.84",
      },
      plan3: {
        costOfEquity: "13.20",
        equityValue: "17045454.55",
        enterpriseValue: "37045454.55",
        weightedAverageCost: "10.12",
      },
      afterTaxEbit: "3750000.00",
      leverageGain: "3402777.78",
      claims: { best: "plan2", leverage: "adds" },
    });
  });

  it("accepts canonical variants of the same values: 05000000.00, 25.0, 1.20 and blanks", () => {
    const same = variant({ ebit: " 05000000.00 ", taxRate: "25.0", beta1: "1.20" });
    expect(calculate(same)).toEqual(calculate(sample));
  });

  it("names only plan 2 as the highest value", () => {
    expect(tiedPlans(sample)).toEqual(["plan2"]);
  });
});

describe("MA-46 contrasts", () => {
  it.each([
    ["a", "0.00", "plan1", "none", [sample1, steep2, steep3]],
    [
      "b",
      "4027777.78",
      "plan3",
      "adds",
      [sample1, sample2, ["12.00", "18750000.00", "38750000.00", "9.68"]],
    ],
    [
      "c",
      "3402777.78",
      "tie",
      "adds",
      [sample1, sample2, ["10.80", "28125000.00", "38125000.00", "9.84"]],
    ],
    ["d", "0.00", "tie", "none", [sample1, sample1, steep3]],
    ["e", "3402777.78", "plan1", "adds", [sample2, sample1, sample3]],
    ["f", "0.00", "plan2", "none", [steep2, sample1, steep3]],
    ["g", "0.00", "plan3", "none", [steep2, steep3, sample1]],
    ["h", "3402777.78", "plan3", "adds", [sample3, sample1, sample2]],
    [
      "r",
      "3402777.78",
      "plan3",
      "adds",
      [sample1, sample2, ["11.28", "27698863.63", "38125000.00", "9.84"]],
    ],
    [
      "k",
      "138888.89",
      "plan2",
      "adds",
      [["10.80", "32986111.11", "37986111.11", "9.87"], sample2, sample3],
    ],
    [
      "x3p",
      "3402777.78",
      "plan2",
      "adds",
      [sample1, sample2, ["13.20", "11363.64", "20011363.64", "18.74"]],
    ],
  ] as const)("%s: gain %s, %s / %s", (name, gain, best, leverage, rows) => {
    const input = contrast(name as ContrastName);
    const figures = figuresOf(input);
    expect(rowsOf(input)).toEqual(rows);
    expect([figures.afterTaxEbit, figures.leverageGain]).toEqual(["3750000.00", gain]);
    expect(figures.claims).toEqual({ best, leverage });
  });

  it.each([
    ["c", ["plan2", "plan3"]],
    ["d", ["plan1", "plan2"]],
    ["r", ["plan3"]],
  ] as const)("%s: the plans sharing the exactly highest value are %j", (name, plans) => {
    expect(tiedPlans(contrast(name))).toEqual(plans);
  });

  it("r: plans 2 and 3 show the same value and cost, yet plan 3 is worth more exactly", () => {
    const [, plan2, plan3] = rowsOf(contrast("r"));
    expect(plan3.slice(2)).toEqual(plan2.slice(2));
    expect(figuresOf(contrast("r")).claims.best).toBe("plan3");
  });

  it("d: of two plans without debt the higher sets the base, so borrowing adds nothing", () => {
    const { leverageGain, claims } = figuresOf(contrast("d"));
    expect([leverageGain, claims.leverage]).toEqual(["0.00", "none"]);
  });

  it("k: plan 1 borrows at an unchanged beta: the same cost of equity, a higher value", () => {
    const [plan1] = rowsOf(contrast("k"));
    expect([plan1[0], plan1[2]]).toEqual(["10.80", "37986111.11"]);
  });
});

describe("MA-46 widths", () => {
  it("w: plan 1's enterprise value is the widest amount, 24 characters grouped", () => {
    const input = contrast("w");
    expect(rowsOf(input)).toEqual([
      ["0.00", "999999999990000.00", "1000000999989999.99", "0.00"],
      ["0.00", "999999999990000.00", "999999999990000.00", "0.00"],
      ["0.05", "1399999999986.00", "1400999999985.99", "0.07"],
    ]);
    const figures = figuresOf(input);
    expect([figures.afterTaxEbit, figures.leverageGain]).toEqual(["999999999.99", "999999999.99"]);
    expect(figures.claims).toEqual({ best: "plan1", leverage: "adds" });
    expect(groupedDecimal(figures.plan1.enterpriseValue)).toBe("1,000,000,999,989,999.99");
  });

  it("w′: plan 1's value shows 0.00 though above zero, plan 3's only its debt", () => {
    const input = contrast("wp");
    expect(rowsOf(input)).toEqual([
      ["120.00", "0.00", "0.00", "120.00"],
      ["20.20", "0.02", "0.02", "20.20"],
      ["120.00", "0.00", "0.01", "38.71"],
    ]);
    const figures = figuresOf(input);
    expect([figures.afterTaxEbit, figures.leverageGain]).toEqual(["0.01", "0.00"]);
    expect(figures.claims).toEqual({ best: "plan2", leverage: "none" });
  });
});

describe("MA-46 textbook cases", () => {
  const cases: [string, CapitalStructureContrast][] = [
    ["sample", ma46],
    ...Object.entries(ma46Contrasts),
  ];

  it.each(cases)("%s: calculates as the textbook expects", (_, { inputs, expected }) => {
    expect(calculate(inputs)).toEqual({ status: "calculated", ...expected });
  });

  it("the textbook's inputs are the task book's", () => {
    const named: Record<keyof typeof ma46Contrasts, ContrastName> = {
      noDebtBest: "a",
      mostDebtBest: "b",
      tieAdds: "c",
      tieNone: "d",
      firstAdds: "e",
      secondNone: "f",
      thirdNone: "g",
      thirdAdds: "h",
      roundedTie: "r",
      flatBeta: "k",
      widest: "w",
      tiniest: "wp",
      interestJustBelow: "x3p",
    };
    expect(ma46.inputs).toEqual(sample);
    for (const [key, name] of Object.entries(named))
      expect(ma46Contrasts[key as keyof typeof named].inputs, key).toEqual(contrast(name));
    const breaks = (["x1", "x2", "x3", "x4", "x5"] as const).map(contrast);
    expect(ma46RuleBreaks.map(({ inputs }) => inputs)).toEqual(breaks);
  });
});

describe("MA-46 performance", () => {
  it("calculates the widest case w in under 50 ms", () => {
    calculate(contrast("w"));
    const started = performance.now();
    const result = calculate(contrast("w"));
    const ms = performance.now() - started;
    console.log(`capitalStructure w: ${ms.toFixed(3)} ms`);
    expect(result.status).toBe("calculated");
    expect(ms).toBeLessThan(50);
  });
});
