import {
  type AiInterpretContext,
  type CreditPolicyInput,
  calculateCreditPolicy,
  creditPolicyContextResult,
} from "@erp/core/application";
import { ma25Contrasts, ma25CreditPolicy } from "@erp/core/textbook";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// FAMA-60 (D1232, D990): the `creditPolicy` scope's cases for the demo answer length guard and
// the search's starts: the sample and every valid contrast (a, b, c, v100, h, w1, w2), which
// witness all three decisions. n1–n3 are field errors and never reach a model.

/**
 * Claims never allowed in an answer (D1232 ③): more sales means loosening credit, the interest as
 * paid interest, a statutory rate, and conclusions on inventory, payables, VAT or income tax.
 */
export const NEVER =
  /销售增加就应放宽|实际支付的利息|法定|存货|应付账款|增值税|所得税|more sales means|interest actually paid|statutory|inventory|payables|\bVAT\b|income tax/iu;

/** The context's result, recomputed as the scope does: the whitelist only. */
export function creditPolicyResult(input: CreditPolicyInput) {
  const result = calculateCreditPolicy(input);
  if (result.status !== "calculated") throw new Error("MA-25 inputs are well-formed");
  return creditPolicyContextResult(result);
}

/** The context the scope builds for `input`; the tests set the language and teaching. */
export const creditPolicyContext = (input: CreditPolicyInput, language: "zh" | "en" = "zh") =>
  ({
    scope: "creditPolicy",
    teaching: true,
    language,
    input,
    result: creditPolicyResult(input),
  }) satisfies AiInterpretContext;

export const creditPolicyAnswerCases: readonly AnswerCase[] = [
  { name: "MA-25", context: creditPolicyContext(ma25CreditPolicy.inputs) },
  ...Object.entries(ma25Contrasts).map(([name, { inputs }]) => ({
    name: `MA-25 ${name}`,
    context: creditPolicyContext(inputs),
  })),
];
