import {
  type AiInterpretContext,
  calculateHighLow,
  type HighLowInput,
  highLowContextResult,
} from "@erp/core/application";
import { ma21Contrasts, ma21HighLow } from "@erp/core/textbook";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// FAMA-51 (D1166, D990): the `highLow` scope's cases for the demo answer length guard: the sample,
// every contrast, the widest twelve periods, and the widest results of each sign (cases 14 and 15)
// with four forecasts each, one of them zero-padded to the wire's 20 characters.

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

/**
 * The longest sentence combination: 12 periods of the widest figures, the highest cost not at a
 * point (extremes `different`), b negative and the forecast outside the range.
 */
const twelveWidest: HighLowInput = {
  rows: Array.from({ length: 12 }, (_, index) => ({
    activity: `${999_999_988 + index}`,
    cost: index === 0 ? "999999999.99" : `${999_999_900 + index}.99`,
  })),
  forecast: "0",
};

/** Cases 14 and 15's points (activities one apart: the widest b, a and y0) with x0 at `forecast`. */
const widestResult = (inputs: HighLowInput, forecast: string): HighLowInput => ({
  ...inputs,
  forecast,
});

/** The widest forecast the wire accepts: 20 characters, quoted by the demo answer as sent. */
export const paddedForecast = "00000000000999999999";

export const highLowAnswerCases: readonly AnswerCase[] = [
  { name: "MA-21", context: highLowContext(ma21HighLow.inputs) },
  ...Object.entries(ma21Contrasts).map(([name, { inputs }]) => ({
    name: `MA-21 ${name}`,
    context: highLowContext(inputs),
  })),
  { name: "MA-21 12 widest periods", context: highLowContext(twelveWidest) },
  ...(["widestNegative", "widestPositive"] as const).flatMap((name) =>
    ["999999998", "999999999", "0", paddedForecast].map((forecast) => ({
      name: `MA-21 ${name}, x0 ${forecast}`,
      context: highLowContext(widestResult(ma21Contrasts[name].inputs, forecast)),
    })),
  ),
];
