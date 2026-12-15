// FAMA-61 (D1233 ④) AC 4–6: the interpret scope's whitelist (four result keys, each column five,
// one claim), each position's words against the 三端措辞 table — what it says and what it never
// says, the sample and cases o, b1, a1 and b included — and the teaching principle.
import {
  type OptimalCashBalanceInput,
  optimalCashBalanceClaimFigures,
  optimalCashBalanceClaimText,
  optimalCashBalanceItems,
  optimalCashBalancePrinciple,
} from "@erp/core/application";
import {
  ma26Contrasts as contrasts,
  ma26Inputs,
  ma26OptimalCashBalance as ma26,
  withMa26,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import {
  optimalCashBalanceInstructions,
  optimalCashBalanceScope,
} from "../../src/application/ai-interpret-scopes/optimal-cash-balance.ts";
import { figuresOf } from "../support/optimal-cash-balance.ts";

type Language = "zh" | "en";
const request = (input: unknown, language: Language = "zh") =>
  ({
    company: "AI",
    month: "2026-01",
    scope: { kind: "optimalCashBalance", input },
    teaching: false,
    language,
  }) as const;

const claimText = (language: Language, input: OptimalCashBalanceInput) => {
  const figures = figuresOf(input);
  return optimalCashBalanceClaimText(
    language,
    figures.claims,
    optimalCashBalanceClaimFigures(figures),
  );
};

/** Each position's phrase. */
const markers = {
  zh: { below: "低于最佳", optimal: "等于最佳", above: "高于最佳" },
  en: {
    below: "is below the optimal",
    optimal: "equals the optimal",
    above: "is above the optimal",
  },
} as const;
const never = [
  /越多越安全|使机会成本最小|使交易成本最小|一定更高|随机模式|米勒|法定|所得税|现金折扣|应收账款/u,
  /safer|minimi[sz]e|must cost more|Miller|statutory|income tax|cash discount|receivables/iu,
];

const cases = [
  ["sample", ma26.inputs],
  ...Object.entries(contrasts).map(([name, example]) => [name, example.inputs]),
] as [string, OptimalCashBalanceInput][];

describe("MA-26 claim words (三端措辞)", () => {
  it.each(cases)("%s says only its own position's words, in Chinese and English", (_, input) => {
    const { position } = figuresOf(input).claims;
    for (const language of ["zh", "en"] as const) {
      const text = claimText(language, input);
      for (const [value, words] of Object.entries(markers[language])) {
        expect(text.includes(words), words).toBe(value === position);
      }
      expect(text).not.toMatch(never[language === "zh" ? 0 : 1]);
    }
  });

  it("quotes the balances and the signed Δ: the sample above, b1 below with Δ 0.00, o equal", () => {
    expect(claimText("zh", ma26.inputs)).toBe(
      "现行现金持有量 100000.00 高于最佳现金持有量 60000.00。按现行持有量计算的总成本减去最佳持有量的总成本为 480.00。",
    );
    expect(claimText("zh", contrasts.centBelow.inputs)).toBe(
      "现行现金持有量 59999.99 低于最佳现金持有量 60000.00。按现行持有量计算的总成本减去最佳持有量的总成本为 0.00。",
    );
    expect(claimText("zh", contrasts.optimal.inputs)).toBe(
      "现行现金持有量等于最佳现金持有量 60000.00。按现行持有量计算的总成本减去最佳持有量的总成本为 0.00。",
    );
  });

  it("the principle names C/2, T/C, the rounding and the assumptions, and no forbidden claim", () => {
    expect(optimalCashBalancePrinciple("zh")).toMatch(
      /C\/2.*T\/C.*0\.01.*不承诺.*最低.*均匀.*不允许短缺.*费用固定/u,
    );
    expect(optimalCashBalancePrinciple("en")).toMatch(
      /C\/2.*T\/C.*0\.01.*not guaranteed.*lowest.*even.*shortages are not allowed.*fixed fee/u,
    );
    expect(optimalCashBalancePrinciple("zh")).not.toMatch(never[0]);
    expect(optimalCashBalancePrinciple("en")).not.toMatch(never[1]);
  });
});

describe("MA-26 interpret scope (D1233 ④)", () => {
  it("the context result is the whitelist", async () => {
    const context = await optimalCashBalanceScope.read(undefined, request(ma26.inputs) as never);
    expect(Object.keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
    expect(context.input).toEqual(ma26Inputs);
    expect(Object.keys(context.result)).toEqual(["optimal", "current", "delta", "claims"]);
    for (const column of [context.result.optimal, context.result.current]) {
      expect(Object.keys(column)).toEqual([...optimalCashBalanceItems]);
    }
    expect(context.result.claims).toEqual({ position: "above" });
    expect(JSON.stringify(context)).not.toMatch(/"status"/u);
  });

  it("accepts exactly the four inputs, without field issues or an attached result", () => {
    const accepts = (input: unknown) => optimalCashBalanceScope.accepts(request(input) as never);
    expect(accepts(ma26.inputs)).toBe(true);
    expect(accepts({ ...ma26.inputs, result: ma26.expected })).toBe(false);
    expect(accepts(withMa26({ opportunityRate: "0" }))).toBe(false);
  });

  it("the Copilot claims instruction reads result.claims", async () => {
    const context = await optimalCashBalanceScope.read(
      undefined,
      request(contrasts.below.inputs, "en") as never,
    );
    const instruction = optimalCashBalanceScope.claims(context);
    expect(instruction).toContain(markers.en.below);
    expect(instruction).toContain("is 900.00.");
    expect(instruction).not.toContain(markers.en.above);
    expect(optimalCashBalanceInstructions).toContain(optimalCashBalancePrinciple("en"));
  });
});
