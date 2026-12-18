import {
  type AiInterpretContext,
  calculateStockValuation,
  type StockValuationInput,
  stockValuationContextResult,
} from "@erp/core/application";
import { ma31Contrasts, ma31StockValuation } from "@erp/core/textbook";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// FAMA-72 (D1290, D990): the `stockValuation` scope's cases for the demo answer length guard and
// the search's starts: the sample and the contrasts a–f, n2′, t1, t2, w1 and w2, which cover all
// six branches. n1–n3 are field errors and n4 a whole-set rule: neither reaches a model.

/** Claims never allowed in any answer (D1290 三端措辞 · 不说). */
export const NEVER =
  /债券|两阶段|非固定增长|负增长|预期报酬率|期望报酬率|内部收益率|优先股|市盈率|增长率高|交易费用|税收|bond|two-stage|non-constant|negative growth|expected return|internal rate|preferred|price-earnings|transaction cost|tax/iu;

/** The context's result, recomputed as the scope does: the whitelist only. */
export function stockValuationResult(input: StockValuationInput) {
  const result = calculateStockValuation(input);
  if (result.status !== "calculated") throw new Error("MA-31 inputs are calculated");
  return stockValuationContextResult(result);
}

/** The context the scope builds for `input`; the tests set the language and teaching. */
export const stockValuationContext = (input: StockValuationInput, language: "zh" | "en" = "zh") =>
  ({
    scope: "stockValuation",
    teaching: true,
    language,
    input,
    result: stockValuationResult(input),
  }) satisfies AiInterpretContext;

export const stockValuationAnswerCases: readonly AnswerCase[] = [
  { name: "MA-31", context: stockValuationContext(ma31StockValuation.inputs) },
  ...Object.entries(ma31Contrasts).map(([name, { inputs }]) => ({
    name: `MA-31 ${name}`,
    context: stockValuationContext(inputs),
  })),
];
