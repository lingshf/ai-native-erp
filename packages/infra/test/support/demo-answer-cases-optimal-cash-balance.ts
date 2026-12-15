import {
  type AiInterpretContext,
  calculateOptimalCashBalance,
  type OptimalCashBalanceInput,
  optimalCashBalanceContextResult,
} from "@erp/core/application";
import { ma26Contrasts, ma26OptimalCashBalance } from "@erp/core/textbook";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// FAMA-61 (D1233, D990): the `optimalCashBalance` scope's cases for the demo answer length guard
// and the search's starts: the sample and every valid contrast (o, b1, a1, b, h0, h0′, r−, r+,
// w1–w6), which witness all three positions. n1–n3 are field errors and never reach a model.

/**
 * Claims never allowed in an answer (D1233 ④): more cash is safer, C* minimises one cost, any
 * other balance must cost more, the random model, statutory or bank rates, and conclusions on
 * income tax, cash discounts or receivables.
 */
export const NEVER =
  /越多越安全|使机会成本最小|使交易成本最小|总成本一定更高|随机模式|米勒|回归线|法定|存款利率|所得税|现金折扣|应收账款|more cash is safer|minimi[sz]es the (?:opportunity|transaction)|must cost more|Miller|return line|statutory|deposit rate|income tax|cash discount|receivables/iu;

/** The context's result, recomputed as the scope does: the whitelist only. */
export function optimalCashBalanceResult(input: OptimalCashBalanceInput) {
  const result = calculateOptimalCashBalance(input);
  if (result.status !== "calculated") throw new Error("MA-26 inputs are well-formed");
  return optimalCashBalanceContextResult(result);
}

/** The context the scope builds for `input`; the tests set the language and teaching. */
export const optimalCashBalanceContext = (
  input: OptimalCashBalanceInput,
  language: "zh" | "en" = "zh",
) =>
  ({
    scope: "optimalCashBalance",
    teaching: true,
    language,
    input,
    result: optimalCashBalanceResult(input),
  }) satisfies AiInterpretContext;

export const optimalCashBalanceAnswerCases: readonly AnswerCase[] = [
  { name: "MA-26", context: optimalCashBalanceContext(ma26OptimalCashBalance.inputs) },
  ...Object.entries(ma26Contrasts).map(([name, { inputs }]) => ({
    name: `MA-26 ${name}`,
    context: optimalCashBalanceContext(inputs),
  })),
];
