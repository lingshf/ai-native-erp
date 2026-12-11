import {
  type AiInterpretContext,
  calculateFairValueInvestment,
  type FairValueInvestmentInputs,
  fairValueInvestmentContextResult,
} from "@erp/core/application";
import { fa17Contrasts, fa17FairValueInvestment, fa17Limits } from "@erp/core/textbook";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// FAMA-35 (D1068, D990): the `fairValueInvestment` scope's cases for the demo answer length guard:
// the sample, contrasts 1, 2 and 5 and the widest context.
const samples: readonly (readonly [string, FairValueInvestmentInputs])[] = [
  ["FA-17", fa17FairValueInvestment.inputs],
  ["FA-17 falling", fa17Contrasts.falling.inputs],
  ["FA-17 soldAtOnce", fa17Contrasts.soldAtOnce.inputs],
  ["FA-17 worthless", fa17Limits.worthless.inputs],
  ["FA-17 widest", fa17Limits.widest.inputs],
  // AUDIT-11 (D1160, FA17-1): the no-transaction-costs sentence on the widest context.
  ["FA-17 widest, no transaction costs", { ...fa17Limits.widest.inputs, transactionCosts: "0.00" }],
  ["FA-17 noCostsNoDividends", fa17Contrasts.noCostsNoDividends.inputs],
];

/** The context's result, recomputed as the scope does; every sample is well-formed. */
export function fairValueInvestmentResult(inputs: FairValueInvestmentInputs) {
  const calculated = calculateFairValueInvestment(inputs);
  if ("status" in calculated) throw new Error("FA-17 samples are always well-formed");
  return fairValueInvestmentContextResult(calculated);
}

export const fairValueInvestmentAnswerCases: readonly AnswerCase[] = samples.map(
  ([name, inputs]) => ({
    name,
    context: {
      scope: "fairValueInvestment",
      teaching: true,
      language: "zh",
      inputs,
      result: fairValueInvestmentResult(inputs),
    } satisfies AiInterpretContext,
  }),
);
