import { type AiInterpretContext, aiInterpretLimits } from "@erp/core/application";
import {
  type HighLowSampleInputs,
  ma21Contrasts as cases,
  ma21HighLow as ma21,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import { highLowContext, NEVER } from "./support/demo-answer-cases-high-low.ts";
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

  it("adds the principles, the method's limitation last, only when teaching", () => {
    expect(answer("zh", ma21.inputs, true)).toContain("会计原理");
    expect(answer("zh", ma21.inputs, false)).not.toContain("会计原理");
    expect(answer("en", ma21.inputs, true)).toContain("Limitation: only two periods are used");
  });
});
