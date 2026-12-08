import {
  type AiInterpretContext,
  calculateDebtInvestment,
  type DebtInvestmentInputs,
  debtInvestmentContextResult,
} from "@erp/core/application";
import { fa15Contrasts, fa15DebtInvestment, fa15Refusals, fa15Widest } from "@erp/core/textbook";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// FAMA-33 (D1055, D990): the `debtInvestment` scope's cases for the demo answer length guard: the
// sample, contrasts 1 and 3, the negative-rate refusal (case 6) and the widest context.
const samples: readonly (readonly [string, DebtInvestmentInputs])[] = [
  ["FA-15", fa15DebtInvestment.inputs],
  ["FA-15 premium", fa15Contrasts.premium.inputs],
  ["FA-15 zeroCoupon", fa15Contrasts.zeroCoupon.inputs],
  ["FA-15 belowZero", fa15Refusals.belowZero.inputs],
  ["FA-15 widest", fa15Widest.inputs],
];

/** The context's result, recomputed as the scope does; every sample is well-formed. */
export function debtInvestmentResult(inputs: DebtInvestmentInputs) {
  const calculated = calculateDebtInvestment(inputs);
  if (calculated.status === "fieldIssues") throw new Error("FA-15 samples are always well-formed");
  return debtInvestmentContextResult(calculated);
}

export const debtInvestmentAnswerCases: readonly AnswerCase[] = samples.map(([name, inputs]) => ({
  name,
  context: {
    scope: "debtInvestment",
    teaching: true,
    language: "zh",
    inputs,
    result: debtInvestmentResult(inputs),
  } satisfies AiInterpretContext,
}));
