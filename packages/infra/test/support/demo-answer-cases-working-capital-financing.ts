import {
  type AiInterpretContext,
  calculateWorkingCapitalFinancing,
  type WorkingCapitalFinancingInput,
  workingCapitalFinancingContextResult,
} from "@erp/core/application";
import { ma42Contrasts, ma42WorkingCapitalFinancing } from "@erp/core/textbook";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// FAMA-91 (D1341, D990): the `workingCapitalFinancing` scope's cases for the demo answer length
// guard and the search's starts: the sample and the contrasts a–e, z′, z″, r, g′, o, x2′ and the
// widest cases w and w2, which cover all five reachable claim combinations. The field errors n1–n8
// and the rule breaks x1, x2 and x1+x2 never reach a model.

/** Claims never allowed in any answer (D1341 三端措辞 · 不说). */
export const NEVER =
  /分录|一定|保证|应当|建议|最优|最佳|放弃现金折扣|实际利率|journal|guarantee|should|recommend|optimal|\bbest\b|effective rate/iu;

/** The context's result, recomputed as the scope does: the whitelist only. */
export function workingCapitalFinancingResult(input: WorkingCapitalFinancingInput) {
  const result = calculateWorkingCapitalFinancing(input);
  if (result.status !== "calculated") throw new Error("MA-42 inputs are calculated");
  return workingCapitalFinancingContextResult(result);
}

/** The context the scope builds for `input`; the tests set the language and teaching. */
export const workingCapitalFinancingContext = (
  input: WorkingCapitalFinancingInput,
  language: "zh" | "en" = "zh",
) =>
  ({
    scope: "workingCapitalFinancing",
    teaching: true,
    language,
    input,
    result: workingCapitalFinancingResult(input),
  }) satisfies AiInterpretContext;

export const workingCapitalFinancingAnswerCases: readonly AnswerCase[] = [
  { name: "MA-42", context: workingCapitalFinancingContext(ma42WorkingCapitalFinancing.inputs) },
  ...Object.entries(ma42Contrasts).map(([name, { inputs }]) => ({
    name: `MA-42 ${name}`,
    context: workingCapitalFinancingContext(inputs),
  })),
];
