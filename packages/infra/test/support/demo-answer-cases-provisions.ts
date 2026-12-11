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

const samples: readonly (readonly [string, ProvisionInput])[] = [
  ["FA-24", fa24Inputs],
  ...Object.entries(fa24Contrasts).flatMap(([name, { inputs, expected }]) =>
    expected.status === "calculated" ? [[`FA-24 ${name}`, inputs] as const] : [],
  ),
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
