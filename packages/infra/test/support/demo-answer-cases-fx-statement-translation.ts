import {
  type AiInterpretContext,
  calculateFxStatementTranslation,
  type FxStatementTranslationInput,
  fxStatementTranslationContextResult,
} from "@erp/core/application";
import { fa32Contrasts, fa32FxStatementTranslation } from "@erp/core/textbook";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// FAMA-63 (D1251, D990): the `fxStatementTranslation` scope's cases for the demo answer length
// guard and the search's starts: the sample and every valid contrast (a–g, c2, e0, z+, z−, z0,
// q1, q2, w1–w4), which witness all nine branches. Cases n1–n3 are field errors and reach no model.

/** Claims never allowed in an answer (D1251 不允许的论断). */
export const NEVER =
  /汇兑|财务费用|计入当期损益|少数股东|处置境外经营|恶性通货膨胀|盈余公积|股利|比较期|汇率相同|汇率不变|期末汇率高于平均汇率|exchange (?:gain|loss)|finance cost|profit or loss|non-controlling|disposal of a foreign operation|hyperinflation|dividend|comparative period|rates? (?:are|is) (?:the same|unchanged)|closing rate (?:is )?above the average/iu;

/** The context's result, recomputed as the scope does: the whitelist only. */
export function fxStatementTranslationResult(input: FxStatementTranslationInput) {
  const result = calculateFxStatementTranslation(input);
  if (result.status !== "calculated") throw new Error("FA-32 inputs are calculated");
  return fxStatementTranslationContextResult(result);
}

/** The context the scope builds for `input`; the tests set the language and teaching. */
export const fxStatementTranslationContext = (
  input: FxStatementTranslationInput,
  language: "zh" | "en" = "zh",
) =>
  ({
    scope: "fxStatementTranslation",
    teaching: true,
    language,
    input,
    result: fxStatementTranslationResult(input),
  }) satisfies AiInterpretContext;

export const fxStatementTranslationAnswerCases: readonly AnswerCase[] = [
  { name: "FA-32", context: fxStatementTranslationContext(fa32FxStatementTranslation.inputs) },
  ...Object.entries(fa32Contrasts).map(([name, { inputs }]) => ({
    name: `FA-32 ${name}`,
    context: fxStatementTranslationContext(inputs),
  })),
];
