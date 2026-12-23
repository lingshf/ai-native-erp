import {
  type AiInterpretContext,
  calculateProjectSensitivity,
  type ProjectSensitivityInput,
  projectSensitivityContextResult,
} from "@erp/core/application";
import { ma40Contrasts, ma40ProjectSensitivity } from "@erp/core/textbook";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// FAMA-87 (D1332, D990): the `projectSensitivity` scope's cases for the demo answer length guard
// and the search's starts: the sample and the contrasts b–f, s1, s2, t, n10, g, g′, h, k and the
// widest case w, which cover all six claim combinations. The field errors and the rule breaks
// h′, k′, z, z′, y and x never reach a model.

/** Claims never allowed in any answer (D1332 三端措辞 · 不说). */
export const NEVER =
  /情景分析|概率|蒙特卡洛|期望值|标准差|实物期权|风险调整|分录|一定|保证|应当|建议|scenario|probabilit|monte carlo|expected value|standard deviation|real option|risk-adjusted|journal|guarantee|\bshould\b|recommend/iu;

/** The context's result, recomputed as the scope does: the whitelist only. */
export function projectSensitivityResult(input: ProjectSensitivityInput) {
  const result = calculateProjectSensitivity(input);
  if (result.status !== "calculated") throw new Error("MA-40 inputs are calculated");
  return projectSensitivityContextResult(result);
}

/** The context the scope builds for `input`; the tests set the language and teaching. */
export const projectSensitivityContext = (
  input: ProjectSensitivityInput,
  language: "zh" | "en" = "zh",
) =>
  ({
    scope: "projectSensitivity",
    teaching: true,
    language,
    input,
    result: projectSensitivityResult(input),
  }) satisfies AiInterpretContext;

export const projectSensitivityAnswerCases: readonly AnswerCase[] = [
  { name: "MA-40", context: projectSensitivityContext(ma40ProjectSensitivity.inputs) },
  ...Object.entries(ma40Contrasts).map(([name, { inputs }]) => ({
    name: `MA-40 ${name}`,
    context: projectSensitivityContext(inputs),
  })),
];
