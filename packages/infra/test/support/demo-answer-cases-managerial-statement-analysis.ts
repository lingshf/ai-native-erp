import {
  type AiInterpretContext,
  calculateManagerialStatementAnalysis,
  type ManagerialStatementAnalysisInput,
  managerialStatementAnalysisContextResult,
} from "@erp/core/application";
import { ma41Contrasts, ma41ManagerialStatementAnalysis } from "@erp/core/textbook";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// FAMA-89 (D1337, D990): the `managerialStatementAnalysis` scope's cases for the demo answer length
// guard and the search's starts: the sample and the contrasts a–k, z′, u, o, r, x2′, x3′ and the
// widest case w, which cover all eleven reachable claim combinations. The field errors n1–n8 and
// the rule breaks x1, x1′, x2, x2″, x3, x3″ and x1+x2 never reach a model.

/** Claims never allowed in any answer (D1337 三端措辞 · 不说). */
export const NEVER =
  /分录|一定|保证|应当|建议|可持续增长|企业价值|平均余额|传统杜邦|journal|guarantee|should|recommend|sustainable growth|valuation|average balance/iu;

/** The context's result, recomputed as the scope does: the whitelist only. */
export function managerialStatementAnalysisResult(input: ManagerialStatementAnalysisInput) {
  const result = calculateManagerialStatementAnalysis(input);
  if (result.status !== "calculated") throw new Error("MA-41 inputs are calculated");
  return managerialStatementAnalysisContextResult(result);
}

/** The context the scope builds for `input`; the tests set the language and teaching. */
export const managerialStatementAnalysisContext = (
  input: ManagerialStatementAnalysisInput,
  language: "zh" | "en" = "zh",
) =>
  ({
    scope: "managerialStatementAnalysis",
    teaching: true,
    language,
    input,
    result: managerialStatementAnalysisResult(input),
  }) satisfies AiInterpretContext;

export const managerialStatementAnalysisAnswerCases: readonly AnswerCase[] = [
  {
    name: "MA-41",
    context: managerialStatementAnalysisContext(ma41ManagerialStatementAnalysis.inputs),
  },
  ...Object.entries(ma41Contrasts).map(([name, { inputs }]) => ({
    name: `MA-41 ${name}`,
    context: managerialStatementAnalysisContext(inputs),
  })),
];
