import {
  type AiInterpretContext,
  calculateFixedAssetDepreciation,
  type FixedAssetDepreciationInputs,
  fixedAssetDepreciationContextResult,
} from "@erp/core/application";
import { fa20Contrasts, fa20FixedAssetDepreciation, fa20Widest } from "@erp/core/textbook";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// FAMA-38 (D1086, D990): the `fixedAssetDepreciation` scope's cases for the demo answer length
// guard: the sample, case 1 (rounding), case 4 (capped), case 7 (widest) and case 8 (one cent);
// FAMA-40 (D1091) adds units of production at the widest figures, used up.
const samples: readonly (readonly [string, FixedAssetDepreciationInputs])[] = [
  ["FA-20", fa20FixedAssetDepreciation.inputs],
  ["FA-20 rounding", fa20Contrasts.rounding.inputs],
  ["FA-20 capped", fa20Contrasts.capped.inputs],
  ["FA-20 widest", fa20Widest.inputs],
  ["FA-20 cent", fa20Contrasts.cent.inputs],
  [
    "FA-20 units used up",
    {
      ...fa20Widest.inputs,
      method: "unitsOfProduction",
      totalUnits: "999999999",
      priorUnits: "333333333",
      periodUnits: "666666666",
    },
  ],
];

/** The context's result, recomputed as the scope does; a field issue is not a context. */
export function fixedAssetDepreciationResult(inputs: FixedAssetDepreciationInputs) {
  const calculated = calculateFixedAssetDepreciation(inputs);
  if (calculated.status === "fieldIssues") throw new Error("FA-20 inputs are well-formed");
  return fixedAssetDepreciationContextResult(calculated);
}

export const fixedAssetDepreciationAnswerCases: readonly AnswerCase[] = samples.map(
  ([name, inputs]) => ({
    name,
    context: {
      scope: "fixedAssetDepreciation",
      teaching: true,
      language: "zh",
      inputs,
      result: fixedAssetDepreciationResult(inputs),
    } satisfies AiInterpretContext,
  }),
);
