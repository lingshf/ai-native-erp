import {
  type AiInterpretContext,
  calculateSafetyStock,
  type SafetyStockInput,
  safetyStockContextResult,
} from "@erp/core/application";
import { ma43Contrasts, ma43SafetyStock } from "@erp/core/textbook";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// FAMA-93 (D1348, D990): the `safetyStock` scope's cases for the demo answer length guard and the
// search's starts: the sample and the contrasts a, b, c, t, k0, u0, u0k0, m, r, z, o, x2′ and w,
// which cover all four claim combinations. The field errors n1–n10 and the rule breaks x1, x1′,
// x2, x2″ and x1+x2 never reach a model.

/** Claims never allowed in any answer (D1348 三端措辞 · 不说). */
export const NEVER =
  /分录|一定|保证|应当|建议|最优|最佳|经济订货量|服务水平|正态分布|标准差|journal|guarantee|\bshould\b|recommend|optimal|\bbest\b|economic order quantity|\beoq\b|service level|normal distribution|standard deviation/iu;

/** The context's result, recomputed as the scope does: the whitelist only. */
export function safetyStockResult(input: SafetyStockInput) {
  const result = calculateSafetyStock(input);
  if (result.status !== "calculated") throw new Error("MA-43 inputs are calculated");
  return safetyStockContextResult(result);
}

/** The context the scope builds for `input`; the tests set the language and teaching. */
export const safetyStockContext = (input: SafetyStockInput, language: "zh" | "en" = "zh") =>
  ({
    scope: "safetyStock",
    teaching: true,
    language,
    input,
    result: safetyStockResult(input),
  }) satisfies AiInterpretContext;

export const safetyStockAnswerCases: readonly AnswerCase[] = [
  { name: "MA-43", context: safetyStockContext(ma43SafetyStock.inputs) },
  ...Object.entries(ma43Contrasts).map(([name, { inputs }]) => ({
    name: `MA-43 ${name}`,
    context: safetyStockContext(inputs),
  })),
];
