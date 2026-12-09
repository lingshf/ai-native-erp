import {
  type AiInterpretContext,
  calculateVariableCosting,
  type VariableCostingInputs,
} from "@erp/core/application";
import { ma16Contrasts, ma16VariableCosting } from "@erp/core/textbook";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// FAMA-39 (D1090, D990): the `variableCosting` scope's cases for the demo answer length guard: the
// sample and every contrast, so each direction and each source sentence is measured.
const samples: readonly (readonly [string, VariableCostingInputs])[] = [
  ["MA-16", ma16VariableCosting.inputs],
  ...Object.entries(ma16Contrasts).map(
    ([name, { inputs }]): readonly [string, VariableCostingInputs] => [`MA-16 ${name}`, inputs],
  ),
];

/** The context's result, recomputed as the scope does; a field issue is not a context. */
export function variableCostingResult(inputs: VariableCostingInputs) {
  const calculated = calculateVariableCosting(inputs);
  if (calculated.status === "fieldIssues") throw new Error("MA-16 inputs are well-formed");
  return calculated;
}

export const variableCostingAnswerCases: readonly AnswerCase[] = samples.map(([name, inputs]) => ({
  name,
  context: {
    scope: "variableCosting",
    teaching: true,
    language: "zh",
    inputs,
    result: variableCostingResult(inputs),
  } satisfies AiInterpretContext,
}));
