import {
  type AiInterpretContext,
  type BondValuationInput,
  bondValuationContextResult,
  calculateBondValuation,
} from "@erp/core/application";
import { ma30BondValuation, ma30Contrasts } from "@erp/core/textbook";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// FAMA-71 (D1285, D990): the `bondValuation` scope's cases for the demo answer length guard and
// the search's starts: the sample and the contrasts a–h, t1–t3, w1, w2, p1 and the two fixed
// witnesses, which cover all nine branches. n1–n3 are field errors and reach no model.

/** Claims never allowed in any answer (D1285 三端措辞 · 不说). */
export const NEVER =
  /到期收益率|半年付息|到期一次还本付息|股票|利率风险|久期|信用评级|交易费用|税收|折价所以|溢价所以|yield to maturity|semi-annual|half-year|paid at maturity in one sum|stock|interest rate risk|duration|credit rating|transaction cost|tax/iu;

/** The context's result, recomputed as the scope does: the whitelist only. */
export function bondValuationResult(input: BondValuationInput) {
  const result = calculateBondValuation(input);
  if (result.status !== "calculated") throw new Error("MA-30 inputs are calculated");
  return bondValuationContextResult(result);
}

/** The context the scope builds for `input`; the tests set the language and teaching. */
export const bondValuationContext = (input: BondValuationInput, language: "zh" | "en" = "zh") =>
  ({
    scope: "bondValuation",
    teaching: true,
    language,
    input,
    result: bondValuationResult(input),
  }) satisfies AiInterpretContext;

export const bondValuationAnswerCases: readonly AnswerCase[] = [
  { name: "MA-30", context: bondValuationContext(ma30BondValuation.inputs) },
  ...Object.entries(ma30Contrasts).map(([name, { inputs }]) => ({
    name: `MA-30 ${name}`,
    context: bondValuationContext(inputs),
  })),
];
