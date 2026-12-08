import {
  type AiInterpretContext,
  calculateFvociDebt,
  type FvociDebtInputs,
  fvociDebtContextResult,
} from "@erp/core/application";
import {
  fa16Contrasts,
  fa16FvociDebt,
  fa16OtherBonds,
  fa16Refusals,
  fa16Widest,
} from "@erp/core/textbook";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// FAMA-34 (D1059, D990): the `fvociDebt` scope's cases for the demo answer length guard: the
// sample, contrasts 1, 3 and 6, the negative-rate refusal (case 8) and the widest context.
const samples: readonly (readonly [string, FvociDebtInputs])[] = [
  ["FA-16", fa16FvociDebt.inputs],
  ["FA-16 negativeMidway", fa16Contrasts.negativeMidway.inputs],
  ["FA-16 heldToMaturity", fa16Contrasts.heldToMaturity.inputs],
  ["FA-16 premiumNegative", fa16OtherBonds.premiumNegative.inputs],
  ["FA-16 belowZero", fa16Refusals.belowZero.inputs],
  ["FA-16 widest", fa16Widest.inputs],
];

/** The context's result, recomputed as the scope does; every sample is well-formed. */
export function fvociDebtResult(inputs: FvociDebtInputs) {
  const calculated = calculateFvociDebt(inputs);
  if (calculated.status === "fieldIssues") throw new Error("FA-16 samples are always well-formed");
  return fvociDebtContextResult(calculated);
}

export const fvociDebtAnswerCases: readonly AnswerCase[] = samples.map(([name, inputs]) => ({
  name,
  context: {
    scope: "fvociDebt",
    teaching: true,
    language: "zh",
    inputs,
    result: fvociDebtResult(inputs),
  } satisfies AiInterpretContext,
}));
