import {
  type AiInterpretContext,
  calculateSustainableGrowth,
  type SustainableGrowthInput,
  sustainableGrowthContextResult,
} from "@erp/core/application";
import { ma36Contrasts, ma36SustainableGrowth } from "@erp/core/textbook";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// FAMA-80 (D1316, D990): the `sustainableGrowth` scope's cases for the demo answer length guard
// and the search's starts: the sample and the contrasts a–f′, w1 and w2, which cover all three
// claim values. n1–n4 are field errors and f a whole-set rule: neither reaches a model.

/** Claims never allowed in any answer (D1316 三端措辞 · 不说). */
export const NEVER =
  /期初权益|opening equity|内含增长率|internal growth|外部融资|external financing|增发多少|how many shares|借多少|how much to borrow|应当增长|应该增长|should grow|should not grow|最优|最好|更好|\bbest\b|\bbetter\b/iu;

/** The context's result, recomputed as the scope does: the whitelist only. */
export function sustainableGrowthResult(input: SustainableGrowthInput) {
  const result = calculateSustainableGrowth(input);
  if (result.status !== "calculated") throw new Error("MA-36 inputs are calculated");
  return sustainableGrowthContextResult(result);
}

/** The context the scope builds for `input`; the tests set the language and teaching. */
export const sustainableGrowthContext = (
  input: SustainableGrowthInput,
  language: "zh" | "en" = "zh",
) =>
  ({
    scope: "sustainableGrowth",
    teaching: true,
    language,
    input,
    result: sustainableGrowthResult(input),
  }) satisfies AiInterpretContext;

export const sustainableGrowthAnswerCases: readonly AnswerCase[] = [
  { name: "MA-36", context: sustainableGrowthContext(ma36SustainableGrowth.inputs) },
  ...Object.entries(ma36Contrasts).map(([name, { inputs }]) => ({
    name: `MA-36 ${name}`,
    context: sustainableGrowthContext(inputs),
  })),
];
