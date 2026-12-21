// FAMA-80 (D1316) AC 1 and 4: MA-36's hand-calculated sample and contrasts a–e, c′, f′, w1 and w2
// in all three figures, their order and the claim (each title names the mistake its case
// catches); the case f whole-set rule; a fixed witness for each claim value and both equality
// boundaries (c: gp = g is within; d: a required retention of exactly 100% is closed by
// retention); c′, where gp shows the same as g yet exceeds it; the widest rows; and the Claim
// 渲染清单 row by row in Chinese and English, figures grouped as the page shows them.
import {
  calculateSustainableGrowth,
  type SustainableGrowthInput,
} from "@erp/core/contracts/sustainable-growth";
import { sustainableGrowthClaims } from "@erp/core/contracts/sustainable-growth-claims";
import {
  ma36Contrasts as contrasts,
  ma36SustainableGrowth as ma36,
  ma36RuleBreaks,
  type SustainableGrowthContrast,
  withMa36,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { claimText, codesOf, figuresOf, grouped } from "../support/sustainable-growth.ts";

type Name = "sample" | keyof typeof contrasts;
const guards: Record<Name, string> = {
  sample: "sample: g = x ÷ (1 − x) on closing equity, not x itself",
  within: "a: gp 8% is within g 8.70%",
  cannotClose: "b: a required retention above 100% cannot be closed by retention",
  equalToRate: "c: gp = g exactly is within",
  shownEqual: "c′: gp 8.70% shows as g yet exceeds the exact 2/23",
  fullRetention: "d: a required retention of exactly 100% is closed by retention",
  noRetention: "e: b = 0 gives g = 0, and gp = 0 is within it",
  belowRule: "f′: ROE × b just below 100% is legal, with a very large g",
  w1: "w1: the widest g, 21 characters grouped",
  w2: "w2: the widest required retention, 13 characters grouped",
};
const cases = [["sample", ma36], ...Object.entries(contrasts)].map(
  ([name, example]) => [guards[name as Name], example] as const,
) as [string, SustainableGrowthContrast][];

describe("MA-36 sustainable growth rate", () => {
  it.each(cases)("%s: every hand-calculated figure, keys in order", (_, example) => {
    expect(JSON.stringify(figuresOf(example.inputs))).toBe(JSON.stringify(example.expected));
  });

  it("the result's keys in order", () => {
    expect(Object.keys(figuresOf(ma36.inputs))).toEqual([
      "status",
      "returnOnEquity",
      "sustainableGrowth",
      "requiredRetention",
      "claims",
    ]);
  });

  it("w1 and w2: the widest g and required retention, grouped", () => {
    const w1 = figuresOf(contrasts.w1.inputs);
    const w2 = figuresOf(contrasts.w2.inputs);
    expect([grouped(w1.sustainableGrowth), grouped(w2.requiredRetention)]).toEqual([
      "99,999,999,999,900.00",
      "50,000,000.00",
    ]);
    expect([grouped(w1.sustainableGrowth).length, grouped(w2.requiredRetention).length]).toEqual([
      21, 13,
    ]);
    expect(grouped(w1.returnOnEquity)).toBe("12,987.01");
  });
});

describe("MA-36 whole-set rule (case f)", () => {
  it.each(ma36RuleBreaks.map((example) => [JSON.stringify(example.inputs), example] as const))(
    "%s: retained_roe_not_below_one, no figures",
    (_, { inputs, issues }) => {
      expect(codesOf(inputs)).toEqual(issues);
      expect(calculateSustainableGrowth(inputs)).toEqual({
        status: "invalid",
        issues: [{ path: [], code: "retained_roe_not_below_one" }],
      });
    },
  );

  it("f′ (b 99.99%) is legal; b = 0 never breaks the rule however large ROE is", () => {
    expect(codesOf(contrasts.belowRule.inputs)).toEqual([]);
    const largest = { profitMargin: "100", assetTurnover: "100", equityMultiplier: "100" };
    expect(codesOf(withMa36({ ...largest, retentionRatio: "0" }))).toEqual([]);
    expect(figuresOf(withMa36({ ...largest, retentionRatio: "0" })).returnOnEquity).toBe(
      "1000000.00",
    );
    expect(codesOf(withMa36({ ...largest, retentionRatio: "0.01" }))).toEqual([
      "retained_roe_not_below_one",
    ]);
  });
});

describe("MA-36 claim (D1316 ⑤)", () => {
  it("fixed witnesses cover all three values: a, the sample and b", () => {
    const witnesses = [contrasts.within, ma36, contrasts.cannotClose];
    expect(witnesses.map(({ inputs }) => figuresOf(inputs).claims.gap)).toEqual([
      "within",
      "retentionCloses",
      "retentionCannotClose",
    ]);
  });

  it("the boundaries are judged exactly: equality is within, then closed by retention", () => {
    // R = 20% (2 × 10^7 in 10^-8), x = 20% (2 × 10^11 in 10^-12), so g = 25%.
    const basis = { returnOnEquity: 20_000_000n, retainedReturn: 200_000_000_000n };
    expect(sustainableGrowthClaims({ ...basis, plannedGrowth: 2_500n }).gap).toBe("within");
    // With b already 100%, any gp above g needs retention above 100%.
    expect(sustainableGrowthClaims({ ...basis, plannedGrowth: 2_501n }).gap).toBe(
      "retentionCannotClose",
    );
    // With b = 40% (x = 8%), breq = gp ÷ (1.25 × 20%) is 100% at gp = 25%.
    const forty = { returnOnEquity: 20_000_000n, retainedReturn: 80_000_000_000n };
    expect(sustainableGrowthClaims({ ...forty, plannedGrowth: 2_500n }).gap).toBe(
      "retentionCloses",
    );
    expect(sustainableGrowthClaims({ ...forty, plannedGrowth: 2_501n }).gap).toBe(
      "retentionCannotClose",
    );
  });

  it("c′: gp and g both show 8.70, yet the claim says gp exceeds g", () => {
    const shown = figuresOf(contrasts.shownEqual.inputs);
    expect([shown.sustainableGrowth, shown.claims.gap]).toEqual(["8.70", "retentionCloses"]);
    expect(figuresOf(withMa36({ plannedGrowth: "8.69" })).claims.gap).toBe("within");
  });
});

describe("MA-36 Claim 渲染清单 (D1253 ②)", () => {
  const both = (input: SustainableGrowthInput) => [claimText("zh", input), claimText("en", input)];
  const zhMethod =
    "权益净利率为 20.00%，可持续增长率 = 20.00% × 40.00% ÷（1 − 20.00% × 40.00%）= 8.70%。";
  const enMethod =
    "Return on equity is 20.00%, so the sustainable growth rate is 20.00% × 40.00% ÷ (1 − 20.00% × 40.00%) = 8.70%.";

  it("retentionCloses (sample), after the method sentence", () => {
    expect(both(ma36.inputs)).toEqual([
      [
        zhMethod,
        "计划增长率 12.00% 超过可持续增长率 8.70%；其他比率不变时，利润留存率需提高到 53.57%。",
      ],
      [
        enMethod,
        "Planned growth of 12.00% exceeds the 8.70% sustainable rate; with the other ratios unchanged, retention must rise to 53.57%.",
      ],
    ]);
  });

  it("within (a) and retentionCannotClose (b)", () => {
    expect(both(contrasts.within.inputs).map(([, gap]) => gap)).toEqual([
      "计划增长率 8.00% 不超过可持续增长率 8.70%，不必增发新股或改变经营效率、财务政策。",
      "Planned growth of 8.00% does not exceed the 8.70% sustainable rate, so no new shares or change in efficiency or financial policy is needed.",
    ]);
    expect(both(contrasts.cannotClose.inputs).map(([, gap]) => gap)).toEqual([
      "计划增长率 50.00% 超过可持续增长率 8.70%；其他比率不变时所需利润留存率 166.67% 超过 100%，只提高留存做不到，需提高经营效率、财务杠杆或增发新股。",
      "Planned growth of 50.00% exceeds the 8.70% sustainable rate; with the other ratios unchanged it needs retention of 166.67%, above 100%, so the company must improve efficiency, raise leverage or issue shares.",
    ]);
  });

  it("w1 and w2 group every figure", () => {
    expect(claimText("zh", contrasts.w1.inputs)).toEqual([
      "权益净利率为 12,987.01%，可持续增长率 = 12,987.01% × 0.77% ÷（1 − 12,987.01% × 0.77%）= 99,999,999,999,900.00%。",
      "计划增长率 100.00% 不超过可持续增长率 99,999,999,999,900.00%，不必增发新股或改变经营效率、财务政策。",
    ]);
    expect(claimText("en", contrasts.w2.inputs)[1]).toBe(
      "Planned growth of 100.00% exceeds the 0.00% sustainable rate; with the other ratios unchanged it needs retention of 50,000,000.00%, above 100%, so the company must improve efficiency, raise leverage or issue shares.",
    );
  });
});
