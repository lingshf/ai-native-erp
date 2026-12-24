import {
  type AiInterpretContext,
  calculateUnequalLifeProjects,
  type UnequalLifeProjectsInput,
  unequalLifeProjectsContextResult,
} from "@erp/core/application";
import { ma45Contrasts, ma45UnequalLifeProjects } from "@erp/core/textbook";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// FAMA-97 (D1362, D990): the `unequalLifeProjects` scope's cases for the demo answer length guard
// and the search's starts: the sample and the contrasts a–i, w, w″ and w′, which cover all eight
// claim combinations. The field errors n1–n11 and the rule breaks x1 and x1′ never reach a model.

/**
 * Words never allowed in any answer (D1362 三端措辞 · 不说, 19 items), checked over the whole
 * answer, teaching paragraph included; English case-insensitive.
 */
export const NEVER =
  /分录|一定|保证|应当|建议|内含报酬率|回收期|现值指数|敏感|通货膨胀|journal|guarantee|should|recommend|internal rate|payback|profitability index|sensitivity|inflation/iu;

/** The context's result, recomputed as the scope does: the whitelist only. */
export function unequalLifeProjectsResult(input: UnequalLifeProjectsInput) {
  const result = calculateUnequalLifeProjects(input);
  if (result.status !== "calculated") throw new Error("MA-45 inputs are calculated");
  return unequalLifeProjectsContextResult(result);
}

/** The context the scope builds for `input`; the tests set the language and teaching. */
export const unequalLifeProjectsContext = (
  input: UnequalLifeProjectsInput,
  language: "zh" | "en" = "zh",
) =>
  ({
    scope: "unequalLifeProjects",
    teaching: true,
    language,
    input,
    result: unequalLifeProjectsResult(input),
  }) satisfies AiInterpretContext;

export const unequalLifeProjectsAnswerCases: readonly AnswerCase[] = [
  { name: "MA-45", context: unequalLifeProjectsContext(ma45UnequalLifeProjects.inputs) },
  ...Object.entries(ma45Contrasts).map(([name, { inputs }]) => ({
    name: `MA-45 ${name}`,
    context: unequalLifeProjectsContext(inputs),
  })),
];
