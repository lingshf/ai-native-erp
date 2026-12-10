import {
  type AiInterpretContext,
  calculateSupportAllocation,
  type SupportAllocationInput,
} from "@erp/core/application";
import { ma17Contrasts, ma17SupportAllocation } from "@erp/core/textbook";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// FAMA-42 (D1120, D990): the `supportAllocation` scope's cases for the demo answer length guard:
// the sample and every contrast; contrast 7 is the longest input (three of each, the largest costs).
const samples: readonly (readonly [string, SupportAllocationInput])[] = [
  ["MA-17", ma17SupportAllocation.inputs],
  ...Object.entries(ma17Contrasts).map(
    ([name, { inputs }]): readonly [string, SupportAllocationInput] => [`MA-17 ${name}`, inputs],
  ),
];

/** The context's result, recomputed as the scope does, without the page's `status`. */
export function supportAllocationResult(input: SupportAllocationInput) {
  const calculated = calculateSupportAllocation(input);
  if (calculated.status === "fieldIssues") throw new Error("MA-17 inputs are well-formed");
  const { status: _ok, ...result } = calculated;
  return result;
}

export const supportAllocationAnswerCases: readonly AnswerCase[] = samples.map(
  ([name, input]) => ({
    name,
    context: {
      scope: "supportAllocation",
      teaching: true,
      language: "zh",
      input,
      result: supportAllocationResult(input),
    } satisfies AiInterpretContext,
  }),
);
