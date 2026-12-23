import {
  type AiInterpretContext,
  calculateVariableConsideration,
  type VariableConsiderationInput,
  variableConsiderationContextResult,
} from "@erp/core/application";
import { fa44Contrasts, fa44VariableConsideration } from "@erp/core/textbook";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// FAMA-90 (D1340, D990): the `variableConsideration` scope's cases for the demo answer length
// guard and the search's starts: the sample and the contrasts a–g, h, k, z′, r, l, o, x1′, x2″
// and the widest case w, which cover all six claim combinations under both methods. The field
// errors n1–n10 and the rule breaks x1, x2, x2′ and x1+x2 never reach a model.

/** Claims never allowed in any answer (D1340 三端措辞 · 不说, the recompute's NEVER list). */
export const NEVER =
  /分录|一定|保证|应当|建议|单独售价|履约进度|收入确认时点|journal|guarantee|should|recommend|stand-alone selling price|progress/iu;

/** The context's result, recomputed as the scope does: the whitelist only. */
export function variableConsiderationResult(input: VariableConsiderationInput) {
  const result = calculateVariableConsideration(input);
  if (result.status !== "calculated") throw new Error("FA-44 inputs are calculated");
  return variableConsiderationContextResult(result);
}

/** The context the scope builds for `input`; the tests set the language and teaching. */
export const variableConsiderationContext = (
  input: VariableConsiderationInput,
  language: "zh" | "en" = "zh",
) =>
  ({
    scope: "variableConsideration",
    teaching: true,
    language,
    input,
    result: variableConsiderationResult(input),
  }) satisfies AiInterpretContext;

export const variableConsiderationAnswerCases: readonly AnswerCase[] = [
  { name: "FA-44", context: variableConsiderationContext(fa44VariableConsideration.inputs) },
  ...Object.entries(fa44Contrasts).map(([name, { inputs }]) => ({
    name: `FA-44 ${name}`,
    context: variableConsiderationContext(inputs),
  })),
];
