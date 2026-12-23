import {
  type AiInterpretContext,
  calculateEquityMethodTransition,
  type EquityMethodTransitionInput,
  equityMethodTransitionContextResult,
} from "@erp/core/application";
import { fa42Contrasts, fa42EquityMethodTransition } from "@erp/core/textbook";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// FAMA-86 (D1331, D990): the `equityMethodTransition` scope's cases for the demo answer length
// guard and the search's starts: the sample and the contrasts a–k, k2, r1′, r2′, r4′ and w1–w3,
// which together cover all nine combinations of the two claims. n1–n4 and n6 are field errors
// and r1–r4 whole-set rules: none reaches a model.

/** Claims never allowed in any answer (D1331 三端措辞 · 不说, the recompute's NEVER list). */
export const NEVER =
  /合并财务报表|合并报表|重新计量|金融资产|分录|借记|贷记|所得税|增资|应当|建议|保证|consolidat|remeasur|financial asset|journal|debit|credit|income tax|should|recommend|guarantee/iu;

/** The context's result, recomputed as the scope does: the whitelist only. */
export function equityMethodTransitionResult(input: EquityMethodTransitionInput) {
  const result = calculateEquityMethodTransition(input);
  if (result.status !== "calculated") throw new Error("FA-42 inputs are calculated");
  return equityMethodTransitionContextResult(result);
}

/** The context the scope builds for `input`; the tests set the language and teaching. */
export const equityMethodTransitionContext = (
  input: EquityMethodTransitionInput,
  language: "zh" | "en" = "zh",
) =>
  ({
    scope: "equityMethodTransition",
    teaching: true,
    language,
    input,
    result: equityMethodTransitionResult(input),
  }) satisfies AiInterpretContext;

export const equityMethodTransitionAnswerCases: readonly AnswerCase[] = [
  { name: "FA-42", context: equityMethodTransitionContext(fa42EquityMethodTransition.inputs) },
  ...Object.entries(fa42Contrasts).map(([name, { inputs }]) => ({
    name: `FA-42 ${name}`,
    context: equityMethodTransitionContext(inputs),
  })),
];
