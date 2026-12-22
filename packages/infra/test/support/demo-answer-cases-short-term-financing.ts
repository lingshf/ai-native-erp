import {
  type AiInterpretContext,
  calculateShortTermFinancing,
  type ShortTermFinancingInput,
  shortTermFinancingContextResult,
} from "@erp/core/application";
import { ma37Contrasts, ma37ShortTermFinancing } from "@erp/core/textbook";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// FAMA-81 (D1319, D990): the `shortTermFinancing` scope's cases for the demo answer length guard
// and the search's starts: the sample and the contrasts a–d, b′, e′, w1 and w2, which cover all
// three claim values. n1–n4 are field errors and e a whole-set rule: neither reaches a model.

/** Claims never allowed in any answer (D1319 三端措辞 · 不说). */
export const NEVER =
  /贴现法|discount method|discounted interest|加息法|add-on|周转信贷|revolving|承诺费|commitment fee|借多少|how much to borrow|何时还款|when to repay|最优|最好|更好|optimal|\bbest\b|\bbetter\b|应收账款机会成本|receivables|坏账|bad debts?|收账费用|collection costs?|最佳现金持有量|cash balance/iu;

/** The context's result, recomputed as the scope does: the whitelist only. */
export function shortTermFinancingResult(input: ShortTermFinancingInput) {
  const result = calculateShortTermFinancing(input);
  if (result.status !== "calculated") throw new Error("MA-37 inputs are calculated");
  return shortTermFinancingContextResult(result);
}

/** The context the scope builds for `input`; the tests set the language and teaching. */
export const shortTermFinancingContext = (
  input: ShortTermFinancingInput,
  language: "zh" | "en" = "zh",
) =>
  ({
    scope: "shortTermFinancing",
    teaching: true,
    language,
    input,
    result: shortTermFinancingResult(input),
  }) satisfies AiInterpretContext;

export const shortTermFinancingAnswerCases: readonly AnswerCase[] = [
  { name: "MA-37", context: shortTermFinancingContext(ma37ShortTermFinancing.inputs) },
  ...Object.entries(ma37Contrasts).map(([name, { inputs }]) => ({
    name: `MA-37 ${name}`,
    context: shortTermFinancingContext(inputs),
  })),
];
