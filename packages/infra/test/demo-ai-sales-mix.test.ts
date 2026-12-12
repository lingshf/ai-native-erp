import {
  type AiInterpretContext,
  aiInterpretLimits,
  type SalesMixClaims,
  type SalesMixVolume,
  salesMixClaimValues,
} from "@erp/core/application";
import {
  type SalesMixSampleInputs,
  ma22Contrasts as cases,
  ma22SalesMix as ma22,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import {
  alternatingProducts,
  NEVER,
  salesMixAnswerCases,
  salesMixContext,
} from "./support/demo-answer-cases-sales-mix.ts";
import {
  combinationOfInput,
  reachableCombinations,
} from "./support/demo-answer-cases-sales-mix-combinations.ts";
import { claimCases, claimExpectations } from "./support/sales-mix-claim-patterns.ts";

// FAMA-53 (D1174 ③) AC 2 and 6: the demo answer quotes the context's own figures in both languages
// and says each claim value's sentence only in that value's cases; every counterexample is checked
// on the whole answer, both languages, with and without the principles (S63 rule 31). The Copilot
// instruction's side is in http/ai-interpret-ma-s64-sales-mix.test.ts.
const answer = (language: "zh" | "en", input: SalesMixSampleInputs, teaching = true) =>
  demoInterpretAnswer({
    ...salesMixContext(input, language),
    teaching,
  } satisfies AiInterpretContext);
const everyAnswer = (input: SalesMixSampleInputs) =>
  (["zh", "en"] as const).flatMap((language) =>
    [true, false].map((teaching) => answer(language, input, teaching)),
  );

/**
 * The widest text of each figure as the demo answer quotes it, ungrouped: the volumes of case 11,
 * W and −F of case 17, the six products all named.
 */
const widestVolume: SalesMixVolume = {
  composite: "199999999998.00",
  units: Array(6).fill("199799999998002.00"),
  revenue: "1198599986006014000139.82",
};
const sixProducts = [1, 2, 3, 4, 5, 6];

/** Every claim combination the gate can reach (D1174, 可达组合), both margin lists full. */
function everyClaims(): SalesMixClaims[] {
  const { breakEven, margins, target } = salesMixClaimValues;
  return breakEven.flatMap((b) => {
    const positive = b === "positive" || b === "zeroFixed";
    const noProfit = b === "everyVolume" || b === "onlyAtZero";
    const targets = target.filter((t) => {
      if (positive) return t === "notEntered" || t === "entered";
      return t !== "entered" && (noProfit || t !== "equalsBreakEven");
    });
    const ratios = positive ? (["shown", "roundsToZero"] as const) : (["notApplicable"] as const);
    const marginValues = positive ? margins : margins.filter((m) => m !== "allPositive");
    return targets.flatMap((t) =>
      ratios.flatMap((ratio) =>
        marginValues.map((m) => ({
          breakEven: b,
          margins: m,
          ratio,
          target: t,
          zeroMarginProducts: sixProducts,
          negativeMarginProducts: sixProducts,
        })),
      ),
    );
  });
}

/** The context of `claims` with every figure at its widest text. */
function widestContext(claims: SalesMixClaims, language: "zh" | "en", teaching: boolean) {
  const positive = claims.ratio !== "notApplicable";
  const entered = claims.target !== "notEntered";
  return {
    scope: "salesMix",
    language,
    teaching,
    input: {
      ...alternatingProducts,
      targetProfit: entered ? "999999999.99" : null,
    },
    result: {
      margins: Array(6).fill("-999999.99"),
      compositeMargin: positive ? "5993999940.05" : "-5993999940.06",
      compositePrice: "5993999940.06",
      ratio: positive ? "100.00" : null,
      breakEven: positive ? widestVolume : null,
      target: positive && entered ? widestVolume : null,
      claims,
    },
  } as AiInterpretContext;
}

/** D990 structural bound per language × teaching: the longest combination at the widest figures. */
function structuralBounds(): Record<string, number> {
  const bounds: Record<string, number> = {};
  for (const language of ["zh", "en"] as const)
    for (const teaching of [true, false])
      bounds[`${language}${teaching ? "+principles" : ""}`] = Math.max(
        ...everyClaims().map(
          (claims) => demoInterpretAnswer(widestContext(claims, language, teaching)).length,
        ),
      );
  return bounds;
}

describe("demoSalesMix", () => {
  it("case 1 (sample): margins, W and the ratio, break-even, the target, the mix principle", () => {
    const zh = answer("zh", ma22.inputs);
    expect(zh).toMatch(/^演示解读/u);
    const parts = [
      "单位边际贡献：产品 1 40.00 元，产品 2 30.00 元，产品 3 15.00 元。",
      "组合单位边际贡献 W = 245.00 元，组合单位售价 S = 690.00 元，加权边际贡献率 35.51%。",
      "保本时各产品销量：产品 1 1200.00 件，产品 2 1800.00 件，产品 3 3000.00 件。",
      "按 2 : 3 : 5 的销售组合，卖出 600.00 个组合单位、销售额 414000.00 时保本",
      "实现目标利润 49000.00 需卖出 800.00 个组合单位，销售额 552000.00。",
      "保本点依赖销售组合",
    ];
    for (const part of parts) expect(zh).toContain(part);
    const order = parts.map((part) => zh.indexOf(part));
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(answer("en", ma22.inputs)).toContain(
      "A target profit of 49000.00 needs 800.00 mix units and revenue of 552000.00.",
    );
    expect(zh).not.toMatch(/产品 1 1600|产品 2 2400|产品 3 4000/u);
  });

  it.each(claimCases)("%s says only its own claims' sentences", (_, input, claims) => {
    const { said, unsaid } = claimExpectations(claims);
    for (const text of everyAnswer(input)) {
      for (const pattern of said) expect(text).toMatch(pattern);
      for (const pattern of unsaid) expect(text).not.toMatch(pattern);
      expect(text).not.toMatch(NEVER);
    }
  });

  it("2: quotes the revenue rounded once, never one recomputed from the shown units", () => {
    const zh = answer("zh", cases.mix.inputs, false);
    expect(zh).toContain("销售额 385875.00 时保本");
    expect(zh).not.toContain("385875.90");
  });

  it("5 and 17: W ≤ 0 quotes W, F and −F, and no break-even or target volume", () => {
    const zh = answer("zh", cases.growingLoss.inputs, false);
    expect(zh).toContain("组合单位边际贡献为 -10.00，小于 0：不卖时亏损固定成本 147000.00");
    expect(zh).toContain("利润最高为 -147000.00");
    expect(zh).not.toMatch(/保本时各产品销量|加权边际贡献率 /u);
    expect(answer("en", cases.widestLoss.inputs)).toContain("W = -5993999940.06");
  });

  it("every case, the alternating margins included, fits the answer limit", () => {
    expect(answer("zh", alternatingProducts)).toContain("产品 3、6 的单位边际贡献为负");
    for (const { name, context } of salesMixAnswerCases)
      for (const language of ["zh", "en"] as const)
        for (const teaching of [true, false]) {
          const text = demoInterpretAnswer({ ...context, language, teaching });
          expect(text.length, name).toBeLessThanOrEqual(aiInterpretLimits.answer);
        }
  });

  it("D990 structural bound: every reachable combination at the widest figures fits", () => {
    expect(everyClaims()).toHaveLength(2 * 2 * 2 * 3 + 2 * 2 * 2 + 2 * 3 * 2);
    for (const length of Object.values(structuralBounds()))
      expect(length).toBeLessThanOrEqual(aiInterpretLimits.answer);
  });

  it("adds the principles, break-even depending on the mix, only when teaching", () => {
    expect(answer("zh", ma22.inputs, true)).toContain("会计原理");
    expect(answer("zh", ma22.inputs, false)).not.toContain("会计原理");
    expect(answer("en", ma22.inputs, true)).toContain("Break-even depends on the mix");
  });

  const notPositive = claimCases.filter(
    ([, , claims]) => claims.breakEven !== "positive" && claims.breakEven !== "zeroFixed",
  );
  it.each(notPositive)("%s (W ≤ 0): the principles give no division formula", (_, input) => {
    expect(answer("zh", input)).toContain("W ≤ 0 时不用除法求保本，保本情况见上文。");
    expect(answer("en", input)).toContain("if W ≤ 0 no division gives break-even");
    for (const language of ["zh", "en"] as const)
      expect(answer(language, input)).not.toMatch(/F \/ W|W > 0/u);
  });

  it("W > 0: the principles give the formulas for W > 0 only", () => {
    expect(answer("zh", ma22.inputs)).toContain("W > 0 时，保本组合单位 = F / W");
    expect(answer("en", cases.zeroFixed.inputs)).toContain("if W > 0, break-even is F / W");
    expect(answer("zh", ma22.inputs)).not.toContain("W ≤ 0");
  });
});

describe("MA-22 length guard starts (D990, rule 33)", () => {
  it("start from every reachable claim combination, each from legal, calculable inputs", () => {
    const reached = salesMixAnswerCases.map(({ context }) =>
      combinationOfInput((context as { input: SalesMixSampleInputs }).input),
    );
    expect(reached).not.toContain(undefined);
    expect(new Set(reached)).toEqual(new Set(reachableCombinations()));
    expect(reachableCombinations()).toHaveLength(39);
  });
});
