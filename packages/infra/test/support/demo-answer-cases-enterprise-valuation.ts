import {
  type AiInterpretContext,
  calculateEnterpriseValuation,
  type EnterpriseValuationInput,
  enterpriseValuationContextResult,
} from "@erp/core/application";
import { ma32Contrasts, ma32EnterpriseValuation } from "@erp/core/textbook";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// FAMA-73 (D1299, D990): the `enterpriseValuation` scope's cases for the demo answer length guard
// and the search's starts: the sample and the contrasts a–e, n2′, t1, t2 and w1–w3, which cover
// all four claim cells. n1–n3 are field errors and n4 a whole-set rule: neither reaches a model.

/** Claims never allowed in any answer (D1299 三端措辞 · 不说). */
export const NEVER =
  /股票价值|股利|股权现金流量|市盈率|市净率|市销率|相对价值|多阶段|负增长|值得投资|不值得|应当收购|经营|不可靠|share value|dividend|equity cash flow|price-earnings|price-to-book|price-to-sales|relative valuation|multi-stage|negative growth|worth investing|should acquire|unreliable/iu;

/** The context's result, recomputed as the scope does: the whitelist only. */
export function enterpriseValuationResult(input: EnterpriseValuationInput) {
  const result = calculateEnterpriseValuation(input);
  if (result.status !== "calculated") throw new Error("MA-32 inputs are calculated");
  return enterpriseValuationContextResult(result);
}

/** The context the scope builds for `input`; the tests set the language and teaching. */
export const enterpriseValuationContext = (
  input: EnterpriseValuationInput,
  language: "zh" | "en" = "zh",
) =>
  ({
    scope: "enterpriseValuation",
    teaching: true,
    language,
    input,
    result: enterpriseValuationResult(input),
  }) satisfies AiInterpretContext;

export const enterpriseValuationAnswerCases: readonly AnswerCase[] = [
  { name: "MA-32", context: enterpriseValuationContext(ma32EnterpriseValuation.inputs) },
  ...Object.entries(ma32Contrasts).map(([name, { inputs }]) => ({
    name: `MA-32 ${name}`,
    context: enterpriseValuationContext(inputs),
  })),
];
