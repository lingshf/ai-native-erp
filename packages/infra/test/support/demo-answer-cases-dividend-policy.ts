import {
  type AiInterpretContext,
  calculateDividendPolicy,
  type DividendPolicyInput,
  dividendPolicyContextResult,
} from "@erp/core/application";
import { ma28Contrasts, ma28DividendPolicy } from "@erp/core/textbook";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// FAMA-68 (D1265, D990): the `dividendPolicy` scope's cases for the demo answer length guard and
// the search's starts: the sample and the valid contrasts a–h, d1–d3 and w1–w4, which witness all
// five reachable branches and both `none` sentences. n1–n3′ are field errors, so they reach no
// model.

/** Claims never allowed in any answer (D1265 三端措辞 · 不说). */
export const NEVER =
  /稳定增长|低正常股利|额外股利|股票股利|股票分割|股票回购|税差|信号理论|一鸟在手|每股股利|最优股利|更好|现金是否充足|steady|stable growth|low regular|extra dividend|stock dividend|stock split|repurchase|buyback|tax preference|signal|bird in the hand|per share|optimal|better policy/iu;

/** The context's result, recomputed as the scope does: the whitelist only. */
export function dividendPolicyResult(input: DividendPolicyInput) {
  const result = calculateDividendPolicy(input);
  if (result.status !== "calculated") throw new Error("MA-28 inputs are calculated");
  return dividendPolicyContextResult(result);
}

/** The context the scope builds for `input`; the tests set the language and teaching. */
export const dividendPolicyContext = (input: DividendPolicyInput, language: "zh" | "en" = "zh") =>
  ({
    scope: "dividendPolicy",
    teaching: true,
    language,
    input,
    result: dividendPolicyResult(input),
  }) satisfies AiInterpretContext;

export const dividendPolicyAnswerCases: readonly AnswerCase[] = [
  { name: "MA-28", context: dividendPolicyContext(ma28DividendPolicy.inputs) },
  ...Object.entries(ma28Contrasts).map(([name, { inputs }]) => ({
    name: `MA-28 ${name}`,
    context: dividendPolicyContext(inputs),
  })),
];
