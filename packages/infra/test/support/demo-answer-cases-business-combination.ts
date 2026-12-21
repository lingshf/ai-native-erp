import {
  type AiInterpretContext,
  type BusinessCombinationInput,
  businessCombinationContextResult,
  calculateBusinessCombination,
} from "@erp/core/application";
import { fa39BusinessCombination, fa39Contrasts } from "@erp/core/textbook";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// FAMA-79 (D1315, D990): the `businessCombination` scope's cases for the demo answer length guard
// and the search's starts: the sample and the contrasts a–h, d′, e′, g′ and w1–w3, which cover
// all four claim cells. n1–n4 are field errors: none reaches a model.

/** Claims never allowed in any answer (D1315 三端措辞 · 不说). */
export const NEVER =
  /减值|抵销|编制合并|合并报表编制|分步|反向购买|递延所得税|直接相关费用|或有对价|应当合并|应当收购|属于同一控制|属于非同一控制|impair|eliminat|preparing consolidated|in stages|step acquisition|reverse acquisition|deferred tax|directly attributable|acquisition-related cost|contingent consideration|should combine|should acquire|should merge|qualifies as/iu;

/** The context's result, recomputed as the scope does: the whitelist only. */
export function businessCombinationResult(input: BusinessCombinationInput) {
  const result = calculateBusinessCombination(input);
  if (result.status !== "calculated") throw new Error("FA-39 inputs are calculated");
  return businessCombinationContextResult(result);
}

/** The context the scope builds for `input`; the tests set the language and teaching. */
export const businessCombinationContext = (
  input: BusinessCombinationInput,
  language: "zh" | "en" = "zh",
) =>
  ({
    scope: "businessCombination",
    teaching: true,
    language,
    input,
    result: businessCombinationResult(input),
  }) satisfies AiInterpretContext;

export const businessCombinationAnswerCases: readonly AnswerCase[] = [
  { name: "FA-39", context: businessCombinationContext(fa39BusinessCombination.inputs) },
  ...Object.entries(fa39Contrasts).map(([name, { inputs }]) => ({
    name: `FA-39 ${name}`,
    context: businessCombinationContext(inputs),
  })),
];
