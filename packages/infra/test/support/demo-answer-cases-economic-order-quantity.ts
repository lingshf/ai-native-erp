import {
  type AiInterpretContext,
  calculateEconomicOrderQuantity,
  type EconomicOrderQuantityInput,
  economicOrderQuantityContextResult,
} from "@erp/core/application";
import { ma20Contrasts, ma20EconomicOrderQuantity, withMa20 } from "@erp/core/textbook";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// FAMA-49 (D1142, D990): the `economicOrderQuantity` scope's cases for the demo answer length
// guard: the sample and the widest context, case 8 with a custom quantity of 1.

/**
 * Claims never allowed, in answers and the Copilot instruction's claims alike (D1142 ⑤): safety
 * stock changing Q, a bigger order always cheaper, a custom quantity cheaper than Q, ordering
 * always equal to holding.
 */
export const NEVER =
  /安全库存会改变|批量越大越省|比经济订货量更省|订货成本总是等于|safety stock changes|bigger orders? (always )?costs? less|cheaper than the economic|always equals? (the )?holding/iu;

/** Case 8 with a custom quantity of 1: the longest figures the page and the answer show. */
export const ma20Widest = withMa20({ ...ma20Contrasts.largest.inputs, customQuantity: "1" });

/** The context's result, recomputed as the scope does: the whitelist only. */
export function economicOrderQuantityResult(input: EconomicOrderQuantityInput) {
  const { result } = calculateEconomicOrderQuantity(input);
  if (result.status !== "ok") throw new Error("MA-20 inputs are well-formed");
  return economicOrderQuantityContextResult(result);
}

/** The context the scope builds for `input`; the limit test sets the language and teaching. */
export const economicOrderQuantityContext = (
  input: EconomicOrderQuantityInput,
  language: "zh" | "en" = "zh",
) =>
  ({
    scope: "economicOrderQuantity",
    teaching: true,
    language,
    input,
    result: economicOrderQuantityResult(input),
  }) satisfies AiInterpretContext;

export const economicOrderQuantityAnswerCases: readonly AnswerCase[] = [
  { name: "MA-20", context: economicOrderQuantityContext(ma20EconomicOrderQuantity.inputs) },
  { name: "MA-20 widest (case 8, Qu 1)", context: economicOrderQuantityContext(ma20Widest) },
];
