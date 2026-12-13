import {
  type AiInterpretContext,
  calculateGovernmentGrant,
  type GovernmentGrantInput,
  governmentGrantContextResult,
} from "@erp/core/application";
import { fa26Contrasts, fa26GovernmentGrant } from "@erp/core/textbook";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// FAMA-52 (D1173, D990): the `governmentGrant` scope's cases for the demo answer length guard: the
// sample and every valid contrast (1–6, 10–12). Cases 7–9 are field errors and never reach a model.

/**
 * Claims never allowed, in answers alike (D1173 ③): which method gives the higher profit, the
 * grant as income to recognise at once, a higher return on assets from the net method. The Copilot
 * instruction names them to forbid them, so only answers are checked against this.
 */
export const NEVER =
  /哪种方法利润更高|净额法利润更高|总额法利润更低|补助是收入应一次计入当期|总资产收益率更高|higher profit|lower profit|recogni[sz]ed? at once|higher return on assets/iu;

/** The context's result, recomputed as the scope does: the whitelist only. */
export function governmentGrantResult(input: GovernmentGrantInput) {
  const result = calculateGovernmentGrant(input);
  if (result.status !== "calculated") throw new Error("FA-26 inputs are well-formed");
  return governmentGrantContextResult(result);
}

/** The context the scope builds for `input`; the tests set the language and teaching. */
export const governmentGrantContext = (input: GovernmentGrantInput, language: "zh" | "en" = "zh") =>
  ({
    scope: "governmentGrant",
    teaching: true,
    language,
    input,
    result: governmentGrantResult(input),
  }) satisfies AiInterpretContext;

export const governmentGrantAnswerCases: readonly AnswerCase[] = [
  { name: "FA-26", context: governmentGrantContext(fa26GovernmentGrant.inputs) },
  ...Object.entries(fa26Contrasts).map(([name, { inputs }]) => ({
    name: `FA-26 ${name}`,
    context: governmentGrantContext(inputs),
  })),
];
