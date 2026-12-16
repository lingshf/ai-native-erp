import {
  type AiInterpretContext,
  calculateErrorCorrection,
  type ErrorCorrectionInput,
  errorCorrectionContextResult,
} from "@erp/core/application";
import { fa35Contrasts, fa35ErrorCorrection } from "@erp/core/textbook";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// FAMA-67 (D1263, D990): the `errorCorrection` scope's cases for the demo answer length guard and
// the search's starts: the sample and the valid contrasts a–f (with c2 and c3), d1–d3 and w1–w4,
// which witness all six branches. n1–n3 are field errors and n3′ an unknown materiality, so they
// reach no model.

/** Claims never allowed in any answer (D1263 三端措辞 · 不说). */
export const NEVER =
  /应交所得税|递延所得税|现金流量|会计政策变更|会计估计变更|不切实可行|附注|tax payable|deferred tax|cash flow|policy change|change in (accounting )?estimate|impracticable|in the notes/iu;

/** What each method's answer never says: this year's profit, or a restatement (三端措辞). */
export const NEVER_FOR = {
  retrospective_restatement:
    /调整本年利润|计入本年损益|计入本期损益|this year's profit|current-period profit/iu,
  current_period:
    /采用追溯|追溯重述法|年初未分配利润调减|is material, so it is restated|opening undistributed profit by/iu,
} as const;

/** The context's result, recomputed as the scope does: the whitelist only. */
export function errorCorrectionResult(input: ErrorCorrectionInput) {
  const result = calculateErrorCorrection(input);
  if (result.status !== "calculated") throw new Error("FA-35 inputs are calculated");
  return errorCorrectionContextResult(result);
}

/** The context the scope builds for `input`; the tests set the language and teaching. */
export const errorCorrectionContext = (input: ErrorCorrectionInput, language: "zh" | "en" = "zh") =>
  ({
    scope: "errorCorrection",
    teaching: true,
    language,
    input,
    result: errorCorrectionResult(input),
  }) satisfies AiInterpretContext;

export const errorCorrectionAnswerCases: readonly AnswerCase[] = [
  { name: "FA-35", context: errorCorrectionContext(fa35ErrorCorrection.inputs) },
  ...Object.entries(fa35Contrasts).map(([name, { inputs }]) => ({
    name: `FA-35 ${name}`,
    context: errorCorrectionContext(inputs),
  })),
];
