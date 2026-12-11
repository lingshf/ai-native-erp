import {
  type AiInterpretContext,
  calculateProvision,
  type ProvisionInput,
  provisionContextResult,
} from "@erp/core/application";
import { fa24Contrasts, fa24Inputs } from "@erp/core/textbook";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// FAMA-48 (D1141 ④, D990): the `provisions` scope's cases for the demo answer length guard: the
// sample and every contrast with figures, among them case 11 (the widest context: five rows,
// recognised, discounted, reimbursement capped). The tie (case 10) has no figures to interpret.

/** The context's result, recomputed as the scope does: the whitelist without `status`. */
export function provisionsResult(input: ProvisionInput) {
  const calculated = calculateProvision(input);
  if (calculated.status !== "calculated") throw new Error("FA-24 cases have figures");
  return provisionContextResult(calculated);
}

/** AUDIT-07 (D1157) FA24-6: the range with equal ends, the task book's input. */
export const degenerateRange: ProvisionInput = {
  ...fa24Contrasts.midpoint.inputs,
  mode: "range",
  low: "100000.00",
  high: "100000.00",
};
/** The degenerate range at the limits: recognised, discounted, the reimbursement capped. */
const degenerateRangeWidest: ProvisionInput = {
  mode: "range",
  low: "999999999.99",
  high: "999999999.99",
  likelihood: "100",
  years: "30",
  rate: "0.01",
  reimbursement: "999999999.99",
  reimbursementCertainty: "100",
};

const samples: readonly (readonly [string, ProvisionInput])[] = [
  ["FA-24", fa24Inputs],
  ...Object.entries(fa24Contrasts).flatMap(([name, { inputs, expected }]) =>
    expected.status === "calculated" ? [[`FA-24 ${name}`, inputs] as const] : [],
  ),
  ["FA-24 degenerateRange", degenerateRange],
  ["FA-24 degenerateRangeWidest", degenerateRangeWidest],
];

export const provisionsAnswerCases: readonly AnswerCase[] = samples.map(([name, input]) => ({
  name,
  context: {
    scope: "provisions",
    teaching: true,
    language: "zh",
    input,
    result: provisionsResult(input),
  } satisfies AiInterpretContext,
}));
