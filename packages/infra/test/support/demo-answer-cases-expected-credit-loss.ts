import {
  type AiInterpretContext,
  calculateExpectedCreditLoss,
  type ExpectedCreditLossInputs,
  expectedCreditLossContextResult,
} from "@erp/core/application";
import { fa18Contrasts, fa18ExpectedCreditLoss, fa18Limits } from "@erp/core/textbook";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// FAMA-36 (D1070, D990): the `expectedCreditLoss` scope's cases for the demo answer length guard:
// the sample, contrasts 1, 3 and 4 and the widest context.
const samples: readonly (readonly [string, ExpectedCreditLossInputs])[] = [
  ["FA-18", fa18ExpectedCreditLoss.inputs],
  ["FA-18 backToStageTwo", fa18Contrasts.backToStageTwo.inputs],
  ["FA-18 oneStageThree", fa18Contrasts.oneStageThree.inputs],
  ["FA-18 twoStageThree", fa18Contrasts.twoStageThree.inputs],
  // AUDIT-11 (D1160, FA18-4): the unchanged sentence with the opening spelled without cents.
  [
    "FA-18 twoStageThree, opening 300000",
    {
      ...fa18Contrasts.twoStageThree.inputs,
      assessments: fa18Contrasts.twoStageThree.inputs.assessments.map((item, index) =>
        index === 0 ? { ...item, expectedLoss: "300000" } : item,
      ),
    },
  ],
  ["FA-18 widest", fa18Limits.widest.inputs],
];

/** The context's result, recomputed as the scope does; a field issue is not a context. */
export function expectedCreditLossResult(inputs: ExpectedCreditLossInputs) {
  const calculated = calculateExpectedCreditLoss(inputs);
  if (calculated.status === "fieldIssues") throw new Error("FA-18 inputs are well-formed");
  return expectedCreditLossContextResult(calculated);
}

export const expectedCreditLossAnswerCases: readonly AnswerCase[] = samples.map(
  ([name, inputs]) => ({
    name,
    context: {
      scope: "expectedCreditLoss",
      teaching: true,
      language: "zh",
      inputs,
      result: expectedCreditLossResult(inputs),
    } satisfies AiInterpretContext,
  }),
);
