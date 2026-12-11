import {
  type AiInterpretContext,
  calculateIntangibleAsset,
  type IntangibleAssetInput,
} from "@erp/core/application";
import { fa22Contrasts, fa22IntangibleAsset, fa22Largest } from "@erp/core/textbook";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// FAMA-43 (D1129, D990): the `intangibleAsset` scope's cases for the demo answer length guard:
// the sample, every contrast and the widest contexts: case 9 (every amount at its limit, 51 rows)
// and the same figures tested in year 1, so the loss and the re-amortisation sentences both appear.
const samples: readonly (readonly [string, IntangibleAssetInput])[] = [
  ["FA-22", fa22IntangibleAsset.inputs],
  ...Object.entries(fa22Contrasts).map(
    ([name, { inputs }]): readonly [string, IntangibleAssetInput] => [`FA-22 ${name}`, inputs],
  ),
  ["FA-22 largest", fa22Largest.inputs],
  [
    "FA-22 largest, year 1 loss",
    { ...fa22Largest.inputs, impairment: { year: "1", recoverable: "512345678.91" } },
  ],
];

/** The context's result, recomputed as the scope does, without the page's `status`. */
export function intangibleAssetResult(input: IntangibleAssetInput) {
  const calculated = calculateIntangibleAsset(input);
  if (calculated.status === "fieldIssues") throw new Error("FA-22 inputs are well-formed");
  const { status: _ok, ...result } = calculated;
  return result;
}

export const intangibleAssetAnswerCases: readonly AnswerCase[] = samples.map(([name, input]) => ({
  name,
  context: {
    scope: "intangibleAsset",
    teaching: true,
    language: "zh",
    input,
    result: intangibleAssetResult(input),
  } satisfies AiInterpretContext,
}));
