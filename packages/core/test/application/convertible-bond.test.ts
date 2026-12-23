// FAMA-85 (D1327) AC 1 and 3: MA-39's hand-calculated sample — its nine-row year table and every
// figure — and contrasts a–e, h, h′, h″, t, q and k10 in all seven figures, their order and the
// claims (each title names what its case catches); the rate of return is MA-6's function on the
// investor's flows; the widest values wC and wB and the other widths; the four whole-set rules in
// their order (r1–r5, r3′) and their exact edges; the six claim pairs' fixed witnesses and the
// exact boundaries h, h′, h″, t and q; and the Claim 渲染清单 row by row in Chinese and English,
// amounts grouped as the page shows them.
import {
  calculateConvertibleBondFinancing,
  type ConvertibleBondFinancingInput,
  convertibleBondResultKeys,
  convertibleBondRuleCodes,
} from "@erp/core/contracts/convertible-bond";
import {
  type ConvertibleBondContrast,
  ma39Contrasts as contrasts,
  ma39ConvertibleBond as ma39,
  ma39RuleBreaks,
  withMa39,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { internalRateOfReturn } from "../../src/contracts/capital-budgeting-irr.ts";
import {
  claimText,
  codesOf,
  figuresOf,
  grouped,
  shownOf,
  units,
  yearRowsOf,
} from "../support/convertible-bond.ts";

type Name = "sample" | keyof typeof contrasts;
const guards: Record<Name, string> = {
  sample: "sample: converts at 1,402.59, IRR 13.14% between 12% and 20%",
  slowGrowth: "a: slower growth still converts, but the cost falls to rd's side",
  redeemed: "b: the conversion value below C is redeemed at C",
  doubleRatio: "c: twice the ratio is too dear for the issuer",
  highCoupon: "d: the floor is the straight-bond value; redeemed yet too dear",
  redeemedWithin: "e: redeemed and within the range",
  atStraightRate: "h: IRR exactly rd is tooLow",
  justAbove: "h′: shows 12.00%, yet the exact IRR is above rd",
  justBelow: "h″: shows 12.00%, the exact IRR below rd",
  atEquityCost: "t: IRR exactly kp is tooHigh",
  atCallPrice: "q: CV_k exactly C is redeemed",
  atMaturity: "k10: called at maturity, eleven rows",
};
const cases = [["sample", ma39], ...Object.entries(contrasts)].map(
  ([name, example]) => [guards[name as Name], example] as const,
) as [string, ConvertibleBondContrast][];
const wC = withMa39({
  ...{ sharePrice: "999999.99", growthRate: "99.99", conversionRatio: "10000", callYear: "10" },
  ...{ faceValue: "999999.99", issuePrice: "999999.99", couponRate: "0", callPrice: "0.01" },
  ...{ straightRate: "0.01", taxRate: "0", equityCost: "99.99" },
});
const wB = withMa39({
  ...{ faceValue: "999999.99", issuePrice: "999999.99", couponRate: "99.99", callYear: "1" },
  ...{ conversionRatio: "1", sharePrice: "1", growthRate: "0", callPrice: "999999.99" },
  ...{ straightRate: "0.01", taxRate: "0", equityCost: "99.99" },
});

describe("MA-39 convertible bond financing", () => {
  it.each(cases)("%s: every hand-calculated figure and claim, keys in order", (_, example) => {
    expect(JSON.stringify(shownOf(example.inputs))).toBe(JSON.stringify(example.expected));
  });

  it("the sample's year table: nine rows, the floor switching to conversion at year 1", () => {
    expect(yearRowsOf(ma39.inputs)).toEqual(ma39.years);
  });

  it.each(cases)("%s: k + 1 rows, the last one the call year's figures", (_, { inputs }) => {
    const { years, ...shown } = figuresOf(inputs);
    expect(years.map(({ year }) => year)).toEqual([...Array(Number(inputs.callYear) + 1).keys()]);
    expect(years.at(-1)).toEqual({
      year: Number(inputs.callYear),
      straightValue: shown.straightValueAtCall,
      conversionValue: shown.conversionValueAtCall,
      floorValue: shown.floorValueAtCall,
    });
  });

  it("the result's keys in order", () => {
    const keys = ["status", ...convertibleBondResultKeys, "years", "claims"];
    expect(Object.keys(figuresOf(ma39.inputs))).toEqual(keys);
    expect(Object.keys(figuresOf(ma39.inputs).claims)).toEqual(["conversion", "range"]);
  });

  it("the rate of return is MA-6's on the coupons, the last with what the investor receives", () => {
    const shown = (input: ConvertibleBondFinancingInput) => figuresOf(input).preTaxCost;
    const flows = [...Array(7).fill(10_000n), 10_000n + 140_259n];
    const k10 = [...Array(9).fill(10_000n), 10_000n + 157_595n];
    const [sample, atMaturity] = [shown(ma39.inputs), shown(contrasts.atMaturity.inputs)];
    expect(internalRateOfReturn(100_000n, flows)).toEqual({ status: "value", rate: sample });
    expect(internalRateOfReturn(100_000n, k10)).toEqual({ status: "value", rate: atMaturity });
  });
});

describe("MA-39 widths (D1327 宽度)", () => {
  it("wC: the widest conversion value, 21 characters grouped, at year 10", () => {
    const { conversionValueAtCall, years } = figuresOf(wC);
    expect(grouped(conversionValueAtCall)).toBe("10,234,881,049,497.60"); // 21 characters
    expect(years).toHaveLength(11);
  });

  it("wB: the widest straight-bond value, 13 characters grouped, at issue", () => {
    const { years, coupon } = figuresOf(wB);
    expect(grouped(years[0]?.straightValue ?? "")).toBe("10,992,503.19");
    expect(grouped(coupon)).toBe("999,899.99");
  });

  it("the widest pre-tax cost of equity and pre-tax cost: 9 and 7 characters", () => {
    const kp = figuresOf(withMa39({ taxRate: "99.99", equityCost: "99.99" })).preTaxEquityCost;
    expect(kp).toBe("999900.00");
    // P 1.00 earns 11.00 in a year: exactly 1,000%, the bisection's upper end.
    const top = withMa39({
      ...{ faceValue: "10", issuePrice: "1", couponRate: "10", term: "1", callYear: "1" },
      ...{ conversionRatio: "1", sharePrice: "0.01", growthRate: "0", callPrice: "10" },
    });
    expect(figuresOf(top).preTaxCost).toBe("1000.00");
  });
});

describe("MA-39 whole-set rules (r1–r5, r3′)", () => {
  it.each(ma39RuleBreaks.map((example) => [example.issues.join(), example] as const))(
    "%s: the first broken rule, no figures",
    (_, { inputs, issues }) => {
      expect(calculateConvertibleBondFinancing(inputs)).toEqual({
        status: "invalid",
        issues: issues.map((code) => ({ path: [], code })),
      });
    },
  );

  it("the four rules in order, each witnessed", () => {
    expect(convertibleBondRuleCodes).toEqual([
      "call_after_term",
      "range_empty",
      "irr_not_positive",
      "irr_out_of_range",
    ]);
    expect(new Set(ma39RuleBreaks.flatMap(({ issues }) => issues))).toEqual(
      new Set(convertibleBondRuleCodes),
    );
  });

  it("each rule's edge: k = n, kp one hundredth above rd, a total one cent above P", () => {
    expect(codesOf(withMa39({ term: "8" }))).toEqual([]);
    expect(codesOf(withMa39({ term: "7" }))).toEqual(["call_after_term"]);
    expect(figuresOf(withMa39({ equityCost: "9.01" })).claims.range).toBe("tooHigh");
    expect(figuresOf(withMa39({ issuePrice: "2202.58" })).preTaxCost).toBe("0.00");
    expect(codesOf(withMa39({ issuePrice: "0.02" }))).toEqual(["irr_out_of_range"]);
  });
});

describe("MA-39 claims (D1327 ⑤)", () => {
  it("six fixed witnesses cover every pair: the sample, e, a, b, c and d", () => {
    const { redeemedWithin, slowGrowth, redeemed, doubleRatio, highCoupon } = contrasts;
    const witnesses = [ma39, redeemedWithin, slowGrowth, redeemed, doubleRatio, highCoupon];
    expect(
      witnesses.map(({ inputs }) => Object.values(figuresOf(inputs).claims).join("/")),
    ).toEqual([
      "convert/within",
      "redeem/within",
      "convert/tooLow",
      "redeem/tooLow",
      "convert/tooHigh",
      "redeem/tooHigh",
    ]);
  });

  it("h, h′ and h″ all show 12.00% = rd, yet only h′ is within", () => {
    const shown = [contrasts.atStraightRate, contrasts.justAbove, contrasts.justBelow].map(
      ({ inputs }) => figuresOf(inputs),
    );
    expect(shown.map(({ preTaxCost }) => preTaxCost)).toEqual(["12.00", "12.00", "12.00"]);
    expect(shown.map(({ claims }) => claims.range)).toEqual(["tooLow", "within", "tooLow"]);
  });

  it("t: IRR exactly kp is tooHigh; q: CV_k exactly C is redeemed, one cent of S0 converts", () => {
    const t = figuresOf(contrasts.atEquityCost.inputs);
    expect([t.preTaxCost, t.preTaxEquityCost, t.claims.range]).toEqual([
      "20.00",
      "20.00",
      "tooHigh",
    ]);
    const q = figuresOf(contrasts.atCallPrice.inputs);
    expect([q.conversionValueAtCall, q.investorReceives, q.claims.conversion]).toEqual([
      "1050.00",
      "1050.00",
      "redeem",
    ]);
    const above = figuresOf(withMa39({ growthRate: "0", sharePrice: "26.26" }));
    expect([above.investorReceives, above.claims.conversion]).toEqual(["1050.40", "convert"]);
    expect(units(above.investorReceives) > units(ma39.inputs.callPrice)).toBe(true);
  });
});

describe("MA-39 Claim 渲染清单 (D1253 ②)", () => {
  const both = (input: ConvertibleBondFinancingInput) => [
    claimText("zh", input),
    claimText("en", input),
  ];

  it("convert and within (sample), after the method sentence", () => {
    expect(both(ma39.inputs)).toEqual([
      [
        "每年利息 100.00，第 8 年末底线价值 1,402.59；投资者现金流的内含报酬率即税前筹资成本 13.14%；税前股权成本 = 15.00% ÷（1 − 25.00%）= 20.00%。",
        "第 8 年末转换价值 1,402.59 高于赎回价格 1,050.00，投资者选择转换。",
        "按本页口径，税前筹资成本 13.14% 高于普通债券利率 12.00%、低于税前股权成本 20.00%，在可接受区间内。",
      ],
      [
        "Coupon 100.00 a year; floor value 1,402.59 at year 8; the investor's IRR, the pre-tax cost, is 13.14%; pre-tax cost of equity = 15.00% ÷ (1 − 25.00%) = 20.00%.",
        "At year 8 the conversion value 1,402.59 is above the call price 1,050.00, so the investor converts.",
        "On this page's basis, the pre-tax cost 13.14% is above the straight-bond rate 12.00% and below the pre-tax cost of equity 20.00%: within the acceptable range.",
      ],
    ]);
  });

  it("redeem and tooLow (b), tooHigh (c)", () => {
    expect(both(contrasts.redeemed.inputs).map((text) => text.slice(1))).toEqual([
      [
        "第 8 年末转换价值 1,031.06 不高于赎回价格 1,050.00，投资者接受赎回。",
        "按本页口径，税前筹资成本 10.43% 不高于普通债券利率 12.00%，投资者不会购买；需提高票面利率或转换比率。",
      ],
      [
        "At year 8 the conversion value 1,031.06 is not above the call price 1,050.00, so the investor takes the call price.",
        "On this page's basis, the pre-tax cost 10.43% is not above the straight-bond rate 12.00%, so investors will not buy; raise the coupon or the conversion ratio.",
      ],
    ]);
    expect(both(contrasts.doubleRatio.inputs).map((text) => text[2])).toEqual([
      "按本页口径，税前筹资成本 20.67% 不低于税前股权成本 20.00%，发行人不会发行；需降低票面利率或转换比率。",
      "On this page's basis, the pre-tax cost 20.67% is not below the pre-tax cost of equity 20.00%, so the issuer will not issue; lower the coupon or the conversion ratio.",
    ]);
  });

  it("wC groups every amount; percentages keep two places ungrouped; k stays whole", () => {
    expect(claimText("en", wC)[1]).toBe(
      "At year 10 the conversion value 10,234,881,049,497.60 is above the call price 0.01, so the investor converts.",
    );
    expect(claimText("zh", withMa39({ taxRate: "99.99", equityCost: "99.99" }))[0]).toContain(
      "税前股权成本 = 99.99% ÷（1 − 99.99%）= 999900.00%。",
    );
    expect(claimText("zh", withMa39({ callYear: "08", callPrice: "1050.0" }))[1]).toBe(
      "第 8 年末转换价值 1,402.59 高于赎回价格 1,050.00，投资者选择转换。",
    );
  });
});
