import { type AiInterpretContext, calculateConsolidationElimination } from "@erp/core/application";
import {
  type ConsolidationSampleInputs,
  fa13ConsolidationElimination,
  fa13Contrasts,
  fa13Refusals,
  fa13Widest,
} from "@erp/core/textbook";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// FAMA-31 (D1046, D990): the `consolidationElimination` scope's cases for the demo answer length
// guard: the sample, every contrast, both refusals and the task book's longest context ("全上限"),
// six entries with entries 3 and 4 at four lines each.
const samples: readonly (readonly [string, ConsolidationSampleInputs])[] = [
  ["FA-13", fa13ConsolidationElimination.inputs],
  ...Object.entries(fa13Contrasts).map(([name, { inputs }]) => [`FA-13 ${name}`, inputs] as const),
  ...Object.entries(fa13Refusals).map(([name, { inputs }]) => [`FA-13 ${name}`, inputs] as const),
  ["FA-13 widest (full upper bound)", fa13Widest.inputs],
];

export const consolidationEliminationAnswerCases: readonly AnswerCase[] = samples.map(
  ([name, inputs]) => ({
    name,
    context: {
      scope: "consolidationElimination",
      teaching: true,
      language: "zh",
      inputs,
      result: calculateConsolidationElimination(inputs),
    } satisfies AiInterpretContext,
  }),
);
