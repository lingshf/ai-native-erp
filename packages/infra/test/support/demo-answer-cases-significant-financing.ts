import {
  type AiInterpretContext,
  calculateSignificantFinancing,
  type SignificantFinancingInput,
  significantFinancingContextResult,
} from "@erp/core/application";
import {
  fa48Contrasts,
  fa48SignificantFinancing,
  type SignificantFinancingSampleInputs,
} from "@erp/core/textbook";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// FAMA-98 (D1364, D990): the `significantFinancing` scope's cases for the demo answer length guard
// and the search's starts: the sample and the contrasts a, b, b′, c, c′, d, d′, e, r1, r2, r3, w
// and w′, which witness all six reachable claim combinations. The field errors n1–n14 never reach
// a model, and there is no whole-set rule.

/** Words never allowed anywhere in an answer (D1364 三端措辞 · 不说), 25 in all. */
export const NEVER =
  /分录|一定|保证|应当|建议|可变对价|退货|积分|合同取得成本|增值税|坏账|租赁|债权投资|journal|guarantee|should|recommend|variable consideration|refund|loyalty|costs to obtain|\bvat\b|bad debt|lease|bond/iu;

/** A textbook case's inputs as the wire takes them: its timing is one of the two values. */
export const sfcInput = (inputs: SignificantFinancingSampleInputs) =>
  inputs as SignificantFinancingInput;

/** The context's result, recomputed as the scope does: the whitelist only. */
export function significantFinancingResult(input: SignificantFinancingInput) {
  const result = calculateSignificantFinancing(input);
  if (result.status !== "calculated") throw new Error("FA-48 inputs are calculated");
  return significantFinancingContextResult(result);
}

/** The context the scope builds for `input`; the tests set the language and teaching. */
export const significantFinancingContext = (
  input: SignificantFinancingInput,
  language: "zh" | "en" = "zh",
) =>
  ({
    scope: "significantFinancing",
    teaching: true,
    language,
    input,
    result: significantFinancingResult(input),
  }) satisfies AiInterpretContext;

export const significantFinancingAnswerCases: readonly AnswerCase[] = [
  {
    name: "FA-48",
    context: significantFinancingContext(sfcInput(fa48SignificantFinancing.inputs)),
  },
  ...Object.entries(fa48Contrasts).map(([name, { inputs }]) => ({
    name: `FA-48 ${name}`,
    context: significantFinancingContext(sfcInput(inputs)),
  })),
];
