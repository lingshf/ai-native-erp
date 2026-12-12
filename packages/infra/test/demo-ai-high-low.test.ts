import {
  type AiInterpretContext,
  aiInterpretLimits,
  type HighLowClaims,
  highLowClaimValues,
  highLowInputSchema,
} from "@erp/core/application";
import {
  type HighLowSampleInputs,
  ma21Contrasts as cases,
  ma21HighLow as ma21,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import { highLowContext, NEVER, paddedForecast } from "./support/demo-answer-cases-high-low.ts";
import { claimCases, claimExpectations } from "./support/high-low-claim-patterns.ts";

// FAMA-51 (D1166 ③) AC 5: the demo answer quotes the context's own figures in both languages and
// says each claim value's sentence only in that value's cases; every counterexample is checked on
// the whole answer, both languages, with and without the principles (S63 rule 31). The Copilot
// instruction's side is in http/ai-interpret-ma-s63-high-low.test.ts.
const answer = (language: "zh" | "en", input: HighLowSampleInputs, teaching = true) =>
  demoInterpretAnswer({
    ...highLowContext(input, language),
    teaching,
  } satisfies AiInterpretContext);
const everyAnswer = (input: HighLowSampleInputs) =>
  (["zh", "en"] as const).flatMap((language) =>
    [true, false].map((teaching) => answer(language, input, teaching)),
  );

/**
 * The widest text of each figure in the context, as the demo answer quotes it: calculated figures
 * ungrouped (cases 14 and 15), the forecast exactly as the request sent it — up to the wire's 20
 * characters, leading zeros included.
 */
const widest = {
  row: 12,
  activity: "999999999",
  cost: "999999999.99",
  forecast: paddedForecast,
  variableRate: "-999999999.9900",
  money: "-999999997990000000.02",
  // |b| < 0.00005 moves a or y0 under 50,000 from a cost of at most 999,999,999.99.
  moneyBesideSmallRate: "1000049999.99",
};

/** The widest each figure can render under `claims`: a figure that shows as zero is short. */
function widestFigures({ variable, fixed }: HighLowClaims) {
  const rateShown = variable === "positive" || variable === "negative";
  const money = rateShown ? widest.money : widest.moneyBesideSmallRate;
  return {
    variableRate: rateShown ? widest.variableRate : "0.0000",
    fixedCost: fixed === "positive" || fixed === "negative" ? money : "0.00",
    forecastCost: money,
  };
}

/**
 * Every claim combination a result can have, the four keys otherwise independent. With costs ≥ 0,
 * a = y high − b·x high, so a negative b makes a positive, and b = 0 makes a = y high, whole cents.
 */
function everyClaims(): HighLowClaims[] {
  const { variable, fixed, extremes, prediction } = highLowClaimValues;
  const fixedWith = (v: HighLowClaims["variable"]): readonly HighLowClaims["fixed"][] => {
    if (v === "negative" || v === "negativeRoundsToZero")
      return ["positive", "positiveRoundsToZero"];
    if (v === "zero") return ["positive", "zero"];
    return fixed;
  };
  return variable.flatMap((v) =>
    fixedWith(v).flatMap((f) =>
      extremes.flatMap((e) =>
        prediction.map((p) => ({ variable: v, fixed: f, extremes: e, prediction: p })),
      ),
    ),
  );
}

/**
 * D990 structural bound per language × teaching: the fixed words of the longest combination with
 * every figure at its widest text in the context.
 */
function structuralBounds(): Record<string, number> {
  const base = highLowContext(cases.widestNegative.inputs);
  const point = { row: widest.row, activity: widest.activity, cost: widest.cost };
  const bounds: Record<string, number> = {};
  for (const language of ["zh", "en"] as const)
    for (const teaching of [true, false])
      bounds[`${language}${teaching ? "+principles" : ""}`] = Math.max(
        ...everyClaims().map(
          (claims) =>
            demoInterpretAnswer({
              ...base,
              language,
              teaching,
              input: {
                ...base.input,
                forecast: claims.prediction === "notEntered" ? null : widest.forecast,
              },
              result: {
                high: point,
                low: point,
                ...widestFigures(claims),
                forecastCost:
                  claims.prediction === "notEntered" ? null : widestFigures(claims).forecastCost,
                claims,
              },
            } as AiInterpretContext).length,
        ),
      );
  return bounds;
}

describe("demoHighLow", () => {
  it("case 1 (sample): the points, b, a, then the forecast, in the task book's order", () => {
    const zh = answer("zh", ma21.inputs);
    expect(zh).toMatch(/^演示解读/u);
    const parts = [
      "高点为第 4 期（业务量 7000，成本 21000.00 元），低点为第 3 期（业务量 3000，成本 12600.00 元）。",
      "业务量最高、最低的两期也是成本最高、最低的两期。",
      "单位变动成本 b = 2.1000 元。",
      "业务量每增加一单位，成本增加 2.1000。",
      "固定成本 a = 6300.00 元。",
      "固定部分为 6300.00。",
      "预测业务量 6500 时，成本为 19950.00 元。",
      "预测业务量在观测范围 [3000, 7000] 内。",
      "方法局限：只用两期数据，受异常期影响大。",
    ];
    for (const part of parts) expect(zh).toContain(part);
    const order = parts.map((part) => zh.indexOf(part));
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(answer("en", ma21.inputs)).toContain(
      "At a forecast activity of 6500 the cost is 19950.00.",
    );
  });

  it.each(claimCases)("%s says only its own claims' sentences", (_, input, claims) => {
    const { said, unsaid } = claimExpectations(claims);
    for (const text of everyAnswer(input)) {
      for (const pattern of said) expect(text).toMatch(pattern);
      for (const pattern of unsaid) expect(text).not.toMatch(pattern);
      expect(text).not.toMatch(NEVER);
    }
  });

  it("9: quotes the forecast rounded once, never one recomputed from the shown a and b", () => {
    const zh = answer("zh", cases.roundsOnce.inputs, false);
    expect(zh).toContain("成本为 19949.74 元");
    expect(zh).not.toContain("19949.57");
  });

  it("4: without a forecast activity, says nothing of a forecast", () => {
    for (const text of everyAnswer(cases.notEntered.inputs)) {
      expect(text).not.toMatch(/预测业务量|forecast activity of/u);
      expect(text).not.toContain("19950.00");
    }
  });

  it("cases 13–15: the longest figures, quoted exactly and within the answer limit", () => {
    expect(answer("en", cases.widestNegative.inputs)).toContain(
      "Fixed cost a = -999999997990000000.02.",
    );
    for (const name of ["widestInput", "widestNegative", "widestPositive"] as const)
      for (const text of everyAnswer(cases[name].inputs))
        expect(text.length).toBeLessThanOrEqual(aiInterpretLimits.answer);
  });

  it("D990 structural bound: every claim combination at the widest context figures fits", () => {
    const valid = (forecast: string) =>
      highLowInputSchema.safeParse({ ...cases.widestNegative.inputs, forecast }).success;
    expect([valid(paddedForecast), valid(`0${paddedForecast}`)]).toEqual([true, false]);
    expect(answer("en", { ...cases.widestNegative.inputs, forecast: paddedForecast })).toContain(
      paddedForecast,
    );
    const longest = structuralBounds();
    for (const length of Object.values(longest))
      expect(length).toBeLessThanOrEqual(aiInterpretLimits.answer);
  });

  it("adds the principles, the method's limitation last, only when teaching", () => {
    expect(answer("zh", ma21.inputs, true)).toContain("会计原理");
    expect(answer("zh", ma21.inputs, false)).not.toContain("会计原理");
    expect(answer("en", ma21.inputs, true)).toContain("Limitation: only two periods are used");
  });
});
