import {
  type AiInterpretContext,
  type BondPayableInputs,
  bondPayableContextResult,
  calculateBondPayable,
} from "@erp/core/application";
import { fa19BondPayable, fa19Contrasts, fa19Limits, fa19Refusals } from "@erp/core/textbook";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// FAMA-37 (D1077, D990): the `bondPayable` scope's cases for the demo answer length guard: the
// sample, case 4 (premium), case 5 (no equity), case 8 (cents) and the widest context (case 9).
const samples: readonly (readonly [string, BondPayableInputs])[] = [
  ["FA-19", fa19BondPayable.inputs],
  ["FA-19 premium", fa19Contrasts.premium.inputs],
  ["FA-19 noEquity", fa19Refusals.noEquity.inputs],
  ["FA-19 cents", fa19Limits.cents.inputs],
  ["FA-19 widest", fa19Limits.widest.inputs],
];

/** The context's result, recomputed as the scope does; a field issue is not a context. */
export function bondPayableResult(inputs: BondPayableInputs) {
  const calculated = calculateBondPayable(inputs);
  if (calculated.status === "fieldIssues") throw new Error("FA-19 inputs are well-formed");
  return bondPayableContextResult(calculated);
}

export const bondPayableAnswerCases: readonly AnswerCase[] = samples.map(([name, inputs]) => ({
  name,
  context: {
    scope: "bondPayable",
    teaching: true,
    language: "zh",
    inputs,
    result: bondPayableResult(inputs),
  } satisfies AiInterpretContext,
}));
