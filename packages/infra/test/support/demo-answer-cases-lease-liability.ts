import {
  type AiInterpretContext,
  calculateLeaseLiability,
  type LeaseLiabilityInputs,
  leaseLiabilityContextResult,
} from "@erp/core/application";
import { fa14Contrasts, fa14LeaseLiability, fa14Widest } from "@erp/core/textbook";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// FAMA-32 (D1047, D990): the `leaseLiability` scope's cases for the demo answer length guard: the
// sample, every contrast and the widest context (every field at its most digits).
const samples: readonly (readonly [string, LeaseLiabilityInputs])[] = [
  ["FA-14", fa14LeaseLiability.inputs],
  ...Object.entries(fa14Contrasts).map(([name, { inputs }]) => [`FA-14 ${name}`, inputs] as const),
  ["FA-14 widest", fa14Widest.inputs],
];

/** The context's result, recomputed as the scope does; every sample is well-formed. */
export function leaseLiabilityResult(inputs: LeaseLiabilityInputs) {
  const calculated = calculateLeaseLiability(inputs);
  if (calculated.status !== "ok") throw new Error("FA-14 samples are always well-formed");
  return leaseLiabilityContextResult(calculated);
}

export const leaseLiabilityAnswerCases: readonly AnswerCase[] = samples.map(([name, inputs]) => ({
  name,
  context: {
    scope: "leaseLiability",
    teaching: true,
    language: "zh",
    inputs,
    result: leaseLiabilityResult(inputs),
  } satisfies AiInterpretContext,
}));
