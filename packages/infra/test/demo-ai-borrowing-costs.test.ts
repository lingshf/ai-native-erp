import { type AiInterpretContext, aiInterpretLimits } from "@erp/core/application";
import {
  type BorrowingCostsSampleInputs,
  fa25BorrowingCosts as fa25,
  fa25Contrasts as cases,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import { claimCases, claimExpectations } from "./support/borrowing-costs-claim-patterns.ts";
import { borrowingCostsContext, NEVER } from "./support/demo-answer-cases-borrowing-costs.ts";

// FAMA-50 (D1149 ③) AC 5: the demo answer quotes the context's own figures in both languages and
// says each claim value's sentence only in that value's cases; every counterexample is checked on
// the whole answer, both languages, with and without the principles (S62 rule 31). The Copilot
// instruction's side is in http/ai-interpret-fa-s62-borrowing-costs.test.ts.
const answer = (language: "zh" | "en", input: BorrowingCostsSampleInputs, teaching = true) =>
  demoInterpretAnswer({
    ...borrowingCostsContext(input, language),
    teaching,
  } satisfies AiInterpretContext);
const everyAnswer = (input: BorrowingCostsSampleInputs) =>
  (["zh", "en"] as const).flatMap((language) =>
    [true, false].map((teaching) => answer(language, input, teaching)),
  );

describe("demoBorrowingCosts", () => {
  it("case 1 (sample): period, specific, general and totals, in the task book's order", () => {
    const zh = answer("zh", fa25.inputs);
    expect(zh).toMatch(/^演示解读/u);
    const parts = [
      "资本化期间为 1 月至 12 月。",
      "非正常中断连续超过 3 个月，中断各月暂停资本化。",
      "本年资本化月份共 8 个月。",
      "专门借款全年利息 120000.00 元，闲置资金收益 3750.00 元，资本化 76250.00 元，费用化 40000.00 元。",
      "其收益 3750.00 元冲减资本化金额。",
      "资本化率 6.8000%，超过专门借款的支出加权平均数 708333.33 元，资本化 48166.67 元",
      "资本化合计 124416.67 元，费用化合计 331833.33 元。",
    ];
    for (const part of parts) expect(zh).toContain(part);
    const order = parts.map((part) => zh.indexOf(part));
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(answer("en", fa25.inputs)).toContain("Total capitalised 124416.67, expensed 331833.33.");
  });

  it.each(claimCases)("%s says only its own claims' sentences", (_, input, claims) => {
    const { said, unsaid } = claimExpectations(claims);
    for (const text of everyAnswer(input)) {
      for (const pattern of said) expect(text).toMatch(pattern);
      for (const pattern of unsaid) expect(text).not.toMatch(pattern);
      expect(text).not.toMatch(NEVER);
    }
  });

  it("2e, 2e′ and 2e″ show the same figures but say different things about the cap", () => {
    const [atCap, more, less] = [cases.atCap, cases.aCentMore, cases.aCentLess].map(({ inputs }) =>
      answer("zh", inputs, false),
    );
    expect(atCap).toContain("恰好等于一般借款利息");
    expect(more).toContain("未超过一般借款利息");
    expect(less).toContain("以实际利息为限");
    expect(atCap).toContain("资本化 59500.00 元，费用化 0.00 元");
    expect(more).toContain("资本化 59500.00 元，费用化 0.00 元");
  });

  it("without specific or general borrowing, quotes no figures for the part that is absent", () => {
    expect(answer("zh", cases.noSpecific.inputs)).not.toContain("专门借款全年利息");
    const noGeneral = answer("en", cases.noGeneral.inputs, false);
    expect(noGeneral).not.toContain("capitalisation rate ");
    expect(noGeneral).toContain("Weighted expenditure above the specific borrowing:");
  });

  it("case 11: the longest figures, quoted exactly and within the answer limit", () => {
    expect(answer("en", cases.largest.inputs)).toContain("Total capitalised 3999999999.96");
    for (const text of everyAnswer(cases.largest.inputs))
      expect(text.length).toBeLessThanOrEqual(aiInterpretLimits.answer);
  });

  it("adds the principles only when teaching", () => {
    expect(answer("zh", fa25.inputs, true)).toContain("会计原理");
    expect(answer("zh", fa25.inputs, false)).not.toContain("会计原理");
    expect(answer("en", fa25.inputs, true)).toContain("Accounting principles");
  });
});
