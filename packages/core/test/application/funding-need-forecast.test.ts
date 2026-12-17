// FAMA-70 (D1278) AC 1, 2, 3 and 4: MA-29's hand-calculated sample and contrasts a, b, c, c2, c3,
// e, e2, f, h, d1–d5 and w1–w3 to the 0.01 in every key and its order (each title names the
// mistake its case catches), the whole-set rule n4 and its edge h, a fixed witness for each of
// the eight reachable branches, the widest rows, the strict seven-key wire schema and the Claim
// 渲染清单 row by row in Chinese and English, amounts grouped as the page shows them.
import {
  calculateFundingNeedForecast,
  fundingNeedForecastInputSchema,
} from "@erp/core/application";
import {
  type FundingNeedForecastContrast,
  ma29Contrasts as contrasts,
  ma29FieldErrors,
  ma29FundingNeedForecast as ma29,
  ma29Inputs,
  ma29RuleBreaks,
  withMa29,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import {
  branchOf,
  claimText,
  everyBranch,
  figuresOf,
  grouped,
  ruleCodesOf,
} from "../support/funding-need-forecast.ts";

type Name = "sample" | keyof typeof contrasts;
const guards: Record<Name, string> = {
  sample: "sample: RE from forecast sales (12,000,000 × 5% × 60%), not base sales",
  surplus: "a: a 10% margin retains more than the rest of the need: E −20,000.00 is a surplus",
  exact: "b: F = 440,000 covers the rest: E is exactly 0.00",
  fullPayout: "f: d = 100 retains nothing",
  doubled: "h: forecast sales exactly twice base sales calculate",
  decline: "c: falling sales release operating assets and liabilities, every row signed",
  declineNeed: "c2: liabilities falling faster than assets still need external funds",
  declineNone: "c3: equal assets and liabilities fall together: N is 0.00",
  unchanged: "e: unchanged sales leave F and RE as a surplus",
  unchangedNone: "e2: unchanged sales with nothing retained: every row 0.00",
  halfUp: "d1: ΔA of exactly half a cent rounds up",
  halfDown: "d2: ΔA of minus half a cent rounds away from zero",
  belowHalf: "d3: under half a cent is dropped from ΔA",
  halfRetained: "d4: RE of exactly half a cent rounds up",
  halfLiability: "d5: ΔL of minus half a cent rounds away from zero",
  w1: "w1: ΔA = N = E = M",
  w2: "w2: N = −M and E at its floor −2,999,999,999.96",
  w3: "w3: ΔS = ΔL = −999,999,999.98",
};
const cases = [["sample", ma29], ...Object.entries(contrasts)].map(
  ([name, example]) => [guards[name as Name], example] as const,
) as [string, FundingNeedForecastContrast][];
const accepts = (input: unknown) => fundingNeedForecastInputSchema.safeParse(input).success;

describe("MA-29 funding need forecast", () => {
  it.each(cases)("%s: every hand-calculated figure, keys in order", (_, example) => {
    expect(JSON.stringify(figuresOf(example.inputs))).toBe(JSON.stringify(example.expected));
  });

  it("the sample, a, b, c2, c, c3, e and e2 witness the eight reachable branches", () => {
    const witnesses = [
      ma29,
      contrasts.surplus,
      contrasts.exact,
      contrasts.declineNeed,
      contrasts.decline,
      contrasts.declineNone,
      contrasts.unchanged,
      contrasts.unchangedNone,
    ];
    expect(witnesses.map(({ inputs }) => branchOf(inputs))).toEqual(everyBranch);
  });

  it("ΔA is rounded from the exact fraction, not from a rounded sales percentage", () => {
    // 100 / 300 = 33.33% rounded first would give 99.99; the exact fraction gives 100.00.
    const input = withMa29({ baseSales: "300", forecastSales: "600", operatingAssets: "100" });
    expect(figuresOf(input).operatingAssetIncrease).toBe("100.00");
  });

  it("the widest rows: E 17 characters grouped (w2), N 15 (w2), E at M (w1)", () => {
    const { w1, w2 } = contrasts;
    expect(grouped(w2.expected.externalFinancing)).toBe("-2,999,999,999.96");
    expect(grouped(w2.expected.totalFinancingNeed)).toHaveLength(15);
    expect(grouped(w1.expected.externalFinancing)).toBe("999,999,999.99");
  });
});

describe("MA-29 whole-set rule (n4, h)", () => {
  it.each(ma29RuleBreaks.map((rule) => [rule.inputs.forecastSales, rule] as const))(
    "n4: S1 = %s is growth_too_large, without a field",
    (_, rule) => {
      expect(ruleCodesOf(rule.inputs)).toEqual(rule.issues);
      expect(calculateFundingNeedForecast(rule.inputs)).toEqual({
        status: "invalid",
        issues: [{ path: [], code: "growth_too_large" }],
      });
    },
  );

  it("exactly twice base sales calculates; one cent more breaks the rule at any size", () => {
    expect(ruleCodesOf(contrasts.doubled.inputs)).toEqual([]);
    expect(figuresOf(withMa29({ baseSales: "0.01", forecastSales: "0.02" })).salesChange).toBe(
      "0.01",
    );
    expect(ruleCodesOf(withMa29({ baseSales: "0.01", forecastSales: "0.03" }))).toEqual([
      "growth_too_large",
    ]);
  });
});

describe("MA-29 wire schema (D1278)", () => {
  it("accepts what the page accepts: leading zeros, whole numbers, 20 characters, -0", () => {
    expect(accepts(ma29.inputs)).toBe(true);
    expect(accepts(withMa29({ operatingAssets: "06000000", payoutRatio: "40" }))).toBe(true);
    expect(accepts(withMa29({ baseSales: "  00000000010000000.00  " }))).toBe(true);
    expect(accepts(withMa29({ financialAssets: "-0" }))).toBe(true);
  });

  it("accepts a broken whole-set rule (n4): that is answered 200 with invalid, not 400", () => {
    expect(accepts(ma29RuleBreaks[0]?.inputs)).toBe(true);
  });

  it("rejects a missing key, extra keys, a result, a number and every field issue (n1–n3′)", () => {
    const { financialAssets: _, ...missing } = ma29Inputs;
    expect(accepts(missing)).toBe(false);
    expect(accepts({ ...ma29Inputs, result: ma29.expected })).toBe(false);
    expect(accepts({ ...ma29Inputs, note: "" })).toBe(false);
    expect(accepts({ ...ma29Inputs, baseSales: 10000000 })).toBe(false);
    for (const { inputs, issues } of ma29FieldErrors)
      expect(accepts(inputs), issues.join(", ")).toBe(false);
  });

  it("names each field issue at its field", () => {
    const parsed = fundingNeedForecastInputSchema.safeParse(
      withMa29({ baseSales: "", netProfitMargin: "-0.01", financialAssets: "x" }),
    );
    expect(parsed.error?.issues.map(({ path, message }) => `${path.join(".")} ${message}`)).toEqual(
      ["baseSales required", "netProfitMargin out_of_range", "financialAssets invalid"],
    );
  });
});

describe("MA-29 Claim 渲染清单 (D1253 ②)", () => {
  const both = (input: FundingNeedForecastContrast["inputs"]) => [
    claimText("zh", input),
    claimText("en", input),
  ];

  it("increase and need (sample): amounts grouped", () => {
    expect(both(ma29.inputs)).toEqual([
      [
        "预计销售收入比基期增加 2,000,000.00，经营资产与经营负债按销售百分比同比例增加。",
        "融资总需求 800,000.00 先由可动用的金融资产 100,000.00 和留存收益增加 360,000.00 满足，还需外部融资 340,000.00。",
      ],
      [
        "Forecast sales rise by 2,000,000.00; operating assets and spontaneous liabilities rise in proportion.",
        "Available financial assets (100,000.00) and the increase in retained earnings (360,000.00) meet part of the total financing need of 800,000.00; 340,000.00 must be raised externally.",
      ],
    ]);
  });

  it("decrease and surplus (c): ΔS and E unsigned, N signed", () => {
    expect(both(contrasts.decline.inputs)).toEqual([
      [
        "预计销售收入比基期减少 1,000,000.00，经营资产与经营负债按销售百分比同比例减少。",
        "融资总需求 -400,000.00 减去可动用的金融资产 100,000.00 和留存收益增加 270,000.00 后，资金剩余 770,000.00，无需外部融资。",
      ],
      [
        "Forecast sales fall by 1,000,000.00; operating assets and spontaneous liabilities fall in proportion.",
        "The total financing need of -400,000.00, less available financial assets (100,000.00) and the increase in retained earnings (270,000.00), leaves a surplus of 770,000.00; no external financing is needed.",
      ],
    ]);
  });

  it("none (b): F as the page echoes it, external financing 0.00", () => {
    expect(both(contrasts.exact.inputs).map((text) => text[1])).toEqual([
      "融资总需求 800,000.00 恰好由可动用的金融资产 440,000.00 和留存收益增加 360,000.00 满足，外部融资额为 0.00。",
      "Available financial assets (440,000.00) and the increase in retained earnings (360,000.00) exactly cover the total financing need of 800,000.00; external financing is 0.00.",
    ]);
  });

  it("unchanged (e): the fixed sentence, then the surplus", () => {
    expect(both(contrasts.unchanged.inputs).map((text) => text[0])).toEqual([
      "预计销售收入与基期相同，经营资产与经营负债不变。",
      "Forecast sales equal base sales; operating assets and spontaneous liabilities do not change.",
    ]);
    expect(claimText("zh", contrasts.unchanged.inputs)[1]).toContain("资金剩余 400,000.00，");
  });

  it("w2 quotes N as −M and E's floor unsigned", () => {
    const [, financing] = claimText("zh", contrasts.w2.inputs);
    expect(financing).toContain("融资总需求 -999,999,999.99 ");
    expect(financing).toContain("资金剩余 2,999,999,999.96，");
  });
});
