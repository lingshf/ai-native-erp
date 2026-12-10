import {
  type AiInterpretContext,
  calculateRevenueRecognition,
  type RevenueRecognitionInput,
} from "@erp/core/application";
import { fa21Contrasts, fa21RevenueRecognition } from "@erp/core/textbook";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// FAMA-41 (D1103, D990): the `revenueRecognition` scope's cases for the demo answer length guard:
// the sample, every contrast and the longest input (five obligations, the largest amounts).
const widest = "999999999.99";
const fiveObligations: RevenueRecognitionInput = {
  transactionPrice: widest,
  obligations: Array.from({ length: 5 }, (_, i) => ({
    ssp: widest,
    method: "over" as const,
    satisfied: false,
    progress: i === 0 ? "100" : "33.33",
  })),
  received: "0.00",
};
const samples: readonly (readonly [string, RevenueRecognitionInput])[] = [
  ["FA-21", fa21RevenueRecognition.inputs],
  ...Object.entries(fa21Contrasts).map(
    ([name, { inputs }]): readonly [string, RevenueRecognitionInput] => [`FA-21 ${name}`, inputs],
  ),
  ["FA-21 five obligations", fiveObligations],
];

/** The context's result, recomputed as the scope does; a field issue is not a context. */
export function revenueRecognitionResult(input: RevenueRecognitionInput) {
  const calculated = calculateRevenueRecognition(input);
  if (calculated.status === "fieldIssues") throw new Error("FA-21 inputs are well-formed");
  return calculated;
}

export const revenueRecognitionAnswerCases: readonly AnswerCase[] = samples.map(
  ([name, input]) => ({
    name,
    context: {
      scope: "revenueRecognition",
      teaching: true,
      language: "zh",
      input,
      result: revenueRecognitionResult(input),
    } satisfies AiInterpretContext,
  }),
);
