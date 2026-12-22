// FAMA-81 (D1319) AC 1 and 4: MA-37's hand-calculated sample and contrasts a–d, b′, e′, w1 and w2
// in all three figures, their order and the claim (each title names the mistake its case
// catches); the case e whole-set rule; a fixed witness for each claim value and the equality
// boundary (b: C = E is indifferent); b′, where C and E show the same yet C is higher; the widest
// rows; and the Claim 渲染清单 row by row in Chinese and English, figures grouped as the page
// shows them.
import {
  calculateShortTermFinancing,
  type ShortTermFinancingInput,
} from "@erp/core/contracts/short-term-financing";
import { shortTermFinancingClaims } from "@erp/core/contracts/short-term-financing-claims";
import {
  ma37Contrasts as contrasts,
  ma37ShortTermFinancing as ma37,
  ma37RuleBreaks,
  type ShortTermFinancingContrast,
  withMa37,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { claimText, codesOf, figuresOf, grouped } from "../support/short-term-financing.ts";

type Name = "sample" | keyof typeof contrasts;
const guards: Record<Name, string> = {
  sample: "sample: C on 360 days over N − D, E on the usable share, not the nominal rate",
  forgo: "a: a longer credit period makes forgoing cheaper than the loan",
  equal: "b: C = E exactly is indifferent",
  shownEqual: "b′: C and E both show 18.18%, yet the exact C is higher",
  noDiscountDays: "c: a zero discount period divides by the whole credit period",
  noBalance: "d: no compensating balance leaves the nominal rate",
  oneDay: "e′: N = D + 1 is legal, with a very large C",
  w1: "w1: the widest C, 14 characters grouped",
  w2: "w2: the widest E and the smallest U",
};
const cases = [["sample", ma37], ...Object.entries(contrasts)].map(
  ([name, example]) => [guards[name as Name], example] as const,
) as [string, ShortTermFinancingContrast][];

describe("MA-37 short-term financing", () => {
  it.each(cases)("%s: every hand-calculated figure, keys in order", (_, example) => {
    expect(JSON.stringify(figuresOf(example.inputs))).toBe(JSON.stringify(example.expected));
  });

  it("the result's keys in order", () => {
    expect(Object.keys(figuresOf(ma37.inputs))).toEqual([
      "status",
      "forgoCost",
      "usableShare",
      "effectiveLoanRate",
      "claims",
    ]);
  });

  it("w1 and w2: the widest C and E, grouped", () => {
    const w1 = figuresOf(contrasts.w1.inputs);
    const w2 = figuresOf(contrasts.w2.inputs);
    expect([grouped(w1.forgoCost), grouped(w2.effectiveLoanRate)]).toEqual([
      "359,964,000.00",
      "1,000,000.00",
    ]);
    expect([grouped(w1.forgoCost).length, grouped(w2.effectiveLoanRate).length]).toEqual([14, 12]);
    expect(w2.usableShare).toBe("0.01");
  });
});

describe("MA-37 whole-set rule (case e)", () => {
  it.each(ma37RuleBreaks.map((example) => [JSON.stringify(example.inputs), example] as const))(
    "%s: credit_not_after_discount, no figures",
    (_, { inputs, issues }) => {
      expect(codesOf(inputs)).toEqual(issues);
      expect(calculateShortTermFinancing(inputs)).toEqual({
        status: "invalid",
        issues: [{ path: [], code: "credit_not_after_discount" }],
      });
    },
  );

  it("e′ (N = D + 1) is legal; N < D breaks the rule too", () => {
    expect(codesOf(contrasts.oneDay.inputs)).toEqual([]);
    expect(codesOf(withMa37({ creditDays: "9" }))).toEqual(["credit_not_after_discount"]);
    expect(codesOf(withMa37({ discountDays: "0", creditDays: "1" }))).toEqual([]);
  });
});

describe("MA-37 claim (D1319 ⑤)", () => {
  it("fixed witnesses cover all three values: the sample, a and b", () => {
    const witnesses = [ma37, contrasts.forgo, contrasts.equal];
    expect(witnesses.map(({ inputs }) => figuresOf(inputs).claims.financing)).toEqual([
      "borrowToTakeDiscount",
      "forgoDiscount",
      "indifferent",
    ]);
  });

  it("the boundary is judged exactly: one hundredth of a percent tips it either way", () => {
    // d 1%, N − D 20: C = 2/11; r 10%, k 45%: E = 2/11.
    const basis = { discountRate: 100n, discountDays: 10n, creditDays: 30n, loanRate: 1_000n };
    expect(shortTermFinancingClaims({ ...basis, compensatingBalance: 4_500n }).financing).toBe(
      "indifferent",
    );
    expect(shortTermFinancingClaims({ ...basis, compensatingBalance: 4_501n }).financing).toBe(
      "forgoDiscount",
    );
    expect(shortTermFinancingClaims({ ...basis, compensatingBalance: 4_499n }).financing).toBe(
      "borrowToTakeDiscount",
    );
  });

  it("b′: C and E both show 18.18, yet the claim says borrow", () => {
    const shown = figuresOf(contrasts.shownEqual.inputs);
    expect([shown.forgoCost, shown.effectiveLoanRate, shown.claims.financing]).toEqual([
      "18.18",
      "18.18",
      "borrowToTakeDiscount",
    ]);
    const above = withMa37({ discountRate: "1", loanRate: "18.19", compensatingBalance: "0" });
    expect(figuresOf(above).claims.financing).toBe("forgoDiscount");
  });
});

describe("MA-37 Claim 渲染清单 (D1253 ②)", () => {
  const both = (input: ShortTermFinancingInput) => [claimText("zh", input), claimText("en", input)];

  it("borrowToTakeDiscount (sample), after the method sentence", () => {
    expect(both(ma37.inputs)).toEqual([
      [
        "放弃现金折扣的成本 = 2.00% ÷（1 − 2.00%）× 360 ÷（30 − 10）= 36.73%；短期借款实际利率 = 12.00% ÷（1 − 20.00%）= 15.00%。",
        "放弃现金折扣的成本 36.73% 高于短期借款实际利率 15.00%，按本页口径应借入短期借款，在折扣期内付款享受折扣。",
      ],
      [
        "Cost of forgoing the discount = 2.00% ÷ (1 − 2.00%) × 360 ÷ (30 − 10) = 36.73%; effective loan rate = 12.00% ÷ (1 − 20.00%) = 15.00%.",
        "The 36.73% cost of forgoing the discount is above the 15.00% effective loan rate, so on this page's basis the company should borrow and pay within the discount period.",
      ],
    ]);
  });

  it("forgoDiscount (a) and indifferent (b)", () => {
    expect(both(contrasts.forgo.inputs).map(([, claim]) => claim)).toEqual([
      "放弃现金折扣的成本 7.27% 低于短期借款实际利率 15.00%，按本页口径应放弃折扣，在信用期末付款。",
      "The 7.27% cost of forgoing the discount is below the 15.00% effective loan rate, so on this page's basis the company should forgo the discount and pay at the end of the credit period.",
    ]);
    expect(both(contrasts.equal.inputs).map(([, claim]) => claim)).toEqual([
      "放弃现金折扣的成本与短期借款实际利率相等，都是 18.18%，按本页口径两种做法成本相同。",
      "The cost of forgoing the discount equals the effective loan rate at 18.18%, so on this page's basis both choices cost the same.",
    ]);
  });

  it("w1 and w2 group every figure; days stay whole", () => {
    expect(claimText("zh", contrasts.w1.inputs)[0]).toBe(
      "放弃现金折扣的成本 = 99.99% ÷（1 − 99.99%）× 360 ÷（1 − 0）= 359,964,000.00%；短期借款实际利率 = 0.01% ÷（1 − 0.00%）= 0.01%。",
    );
    expect(claimText("en", contrasts.w2.inputs)[1]).toBe(
      "The 0.01% cost of forgoing the discount is below the 1,000,000.00% effective loan rate, so on this page's basis the company should forgo the discount and pay at the end of the credit period.",
    );
    expect(claimText("zh", withMa37({ creditDays: "030", discountRate: "2" }))[0]).toContain(
      "2.00% ÷（1 − 2.00%）× 360 ÷（30 − 10）",
    );
  });
});
