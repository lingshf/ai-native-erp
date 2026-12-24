import {
  type AiInterpretContext,
  type CustomerLoyaltyPointsInput,
  calculateCustomerLoyaltyPoints,
  customerLoyaltyPointsContextResult,
} from "@erp/core/application";
import { fa45Contrasts, fa45CustomerLoyaltyPoints } from "@erp/core/textbook";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// FAMA-92 (D1347, D990): the `customerLoyaltyPoints` scope's cases for the demo answer length
// guard and the search's starts: the sample and the contrasts t, a–h, q, x1′, x3′, r1, r2, u and
// w, which witness all nine claim combinations. The field errors n1–n10 and the rule breaks
// x1–x3 never reach a model.

/** Words never allowed anywhere in an answer (D1347 三端措辞 · 不说). */
export const NEVER =
  /分录|一定|保证|应当|建议|可变对价|期望值|退货|journal|guarantee|should|recommend|variable consideration|expected value|refund/iu;

/** The context's result, recomputed as the scope does: the whitelist only. */
export function customerLoyaltyPointsResult(input: CustomerLoyaltyPointsInput) {
  const result = calculateCustomerLoyaltyPoints(input);
  if (result.status !== "calculated") throw new Error("FA-45 inputs are calculated");
  return customerLoyaltyPointsContextResult(result);
}

/** The context the scope builds for `input`; the tests set the language and teaching. */
export const customerLoyaltyPointsContext = (
  input: CustomerLoyaltyPointsInput,
  language: "zh" | "en" = "zh",
) =>
  ({
    scope: "customerLoyaltyPoints",
    teaching: true,
    language,
    input,
    result: customerLoyaltyPointsResult(input),
  }) satisfies AiInterpretContext;

export const customerLoyaltyPointsAnswerCases: readonly AnswerCase[] = [
  { name: "FA-45", context: customerLoyaltyPointsContext(fa45CustomerLoyaltyPoints.inputs) },
  ...Object.entries(fa45Contrasts).map(([name, { inputs }]) => ({
    name: `FA-45 ${name}`,
    context: customerLoyaltyPointsContext(inputs),
  })),
];
