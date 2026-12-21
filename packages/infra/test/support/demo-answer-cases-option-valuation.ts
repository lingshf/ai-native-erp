import {
  type AiInterpretContext,
  calculateOptionValuation,
  type OptionValuationInput,
  optionValuationContextResult,
} from "@erp/core/application";
import { ma35Contrasts, ma35OptionValuation } from "@erp/core/textbook";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// FAMA-78 (D1312, D990): the `optionValuation` scope's cases for the demo answer length guard and
// the search's starts: the sample and the contrasts a–f, w1 and w2, which cover all four claim
// cells. n1–n3 are field errors and x a whole-set rule: neither reaches a model.

/** Claims never allowed in any answer (D1312 三端措辞 · 不说). */
export const NEVER =
  /布莱克|斯科尔斯|Black-Scholes|多期|multi-period|美式|American option|提前行权|early exercise|股利调整|dividend adjust|实物期权|real option|应当买入|应当卖出|应当行权|should buy|should sell|should exercise|隐含波动率|implied volatility|股份支付|share-based payment/iu;

/** The context's result, recomputed as the scope does: the whitelist only. */
export function optionValuationResult(input: OptionValuationInput) {
  const result = calculateOptionValuation(input);
  if (result.status !== "calculated") throw new Error("MA-35 inputs are calculated");
  return optionValuationContextResult(result);
}

/** The context the scope builds for `input`; the tests set the language and teaching. */
export const optionValuationContext = (input: OptionValuationInput, language: "zh" | "en" = "zh") =>
  ({
    scope: "optionValuation",
    teaching: true,
    language,
    input,
    result: optionValuationResult(input),
  }) satisfies AiInterpretContext;

export const optionValuationAnswerCases: readonly AnswerCase[] = [
  { name: "MA-35", context: optionValuationContext(ma35OptionValuation.inputs) },
  ...Object.entries(ma35Contrasts).map(([name, { inputs }]) => ({
    name: `MA-35 ${name}`,
    context: optionValuationContext(inputs),
  })),
];
