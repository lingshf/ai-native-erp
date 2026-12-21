import {
  type AiInterpretContext,
  calculateProductPricing,
  type ProductPricingInput,
  productPricingContextResult,
} from "@erp/core/application";
import { ma33Contrasts, ma33ProductPricing } from "@erp/core/textbook";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// FAMA-76 (D1310, D990): the `productPricing` scope's cases for the demo answer length guard and
// the search's starts: the sample and the contrasts a–e, t1–t3, w1–w3 and n4, which cover all
// four claim cells. n1–n3 are field errors, which never reach a model; there is no whole-set rule.

/** Claims never allowed in any answer (D1310 三端措辞 · 不说). */
export const NEVER =
  /转移价格|应当定价|应当降价|应当停产|停产|接受订单|需求弹性|竞争对手|价格歧视|经营好坏|卖不出去|transfer pric|should be priced|should cut|should drop|discontinue|accept the order|elasticity|competitor|price discrimination|cannot sell|won't sell/iu;

/** The context's result, recomputed as the scope does: the whitelist only. */
export function productPricingResult(input: ProductPricingInput) {
  const result = calculateProductPricing(input);
  if (result.status !== "calculated") throw new Error("MA-33 inputs are calculated");
  return productPricingContextResult(result);
}

/** The context the scope builds for `input`; the tests set the language and teaching. */
export const productPricingContext = (input: ProductPricingInput, language: "zh" | "en" = "zh") =>
  ({
    scope: "productPricing",
    teaching: true,
    language,
    input,
    result: productPricingResult(input),
  }) satisfies AiInterpretContext;

export const productPricingAnswerCases: readonly AnswerCase[] = [
  { name: "MA-33", context: productPricingContext(ma33ProductPricing.inputs) },
  ...Object.entries(ma33Contrasts).map(([name, { inputs }]) => ({
    name: `MA-33 ${name}`,
    context: productPricingContext(inputs),
  })),
];
