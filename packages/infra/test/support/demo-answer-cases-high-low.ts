import {
  type AiInterpretContext,
  calculateHighLow,
  type HighLowInput,
  highLowContextResult,
} from "@erp/core/application";
import { ma21Contrasts, ma21HighLow } from "@erp/core/textbook";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// FAMA-51 (D1166, D990): the `highLow` scope's cases for the demo answer length guard: the sample,
// the widest input (case 13) and the widest results of each sign (cases 14 and 15).

/**
 * Claims never allowed, in answers alike (D1166 ③): the high-low method using all the data, a
 * negative b meaning economies of scale, a negative a meaning a loss, the forecast computed from
 * the shown a and b, the method more accurate than regression. The Copilot instruction names them
 * to forbid them, so only answers are checked against this.
 */
export const NEVER =
  /高低点法用了全部数据|规模经济|说明亏损|由展示的 a、b 计算|比回归更准确|uses all the data|economies of scale|means a loss|from the shown a and b|more accurate than regression/iu;

/** The context's result, recomputed as the scope does: the whitelist only. */
export function highLowResult(input: HighLowInput) {
  const result = calculateHighLow(input);
  if (result.status !== "calculated") throw new Error("MA-21 inputs are well-formed");
  return highLowContextResult(result);
}

/** The context the scope builds for `input`; the tests set the language and teaching. */
export const highLowContext = (input: HighLowInput, language: "zh" | "en" = "zh") =>
  ({
    scope: "highLow",
    teaching: true,
    language,
    input,
    result: highLowResult(input),
  }) satisfies AiInterpretContext;

export const highLowAnswerCases: readonly AnswerCase[] = [
  { name: "MA-21", context: highLowContext(ma21HighLow.inputs) },
  {
    name: "MA-21 widest input (case 13)",
    context: highLowContext(ma21Contrasts.widestInput.inputs),
  },
  {
    name: "MA-21 widest negative (case 14)",
    context: highLowContext(ma21Contrasts.widestNegative.inputs),
  },
  {
    name: "MA-21 widest positive (case 15)",
    context: highLowContext(ma21Contrasts.widestPositive.inputs),
  },
];
