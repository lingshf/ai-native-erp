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
// six entries with entries 3 and 4 at four lines each. #905 review adds the shapes AUDIT-05's
// clauses make longest: the sample with dividends only (1,201 characters before the fix), an
// income elimination with only an `nciIncome` line, and the widest figures for a loss with and
// without dividends and for dividends only (`parentOwnIncome` negative widens the totals).
const widest = (overrides: Partial<ConsolidationSampleInputs>): ConsolidationSampleInputs => ({
  ...fa13Widest.inputs,
  cost: "999999999.99",
  ownershipPercent: "66.67",
  parentOwnIncome: "-999999999.99",
  ...overrides,
});
const samples: readonly (readonly [string, ConsolidationSampleInputs])[] = [
  ["FA-13", fa13ConsolidationElimination.inputs],
  ...Object.entries(fa13Contrasts).map(([name, { inputs }]) => [`FA-13 ${name}`, inputs] as const),
  ...Object.entries(fa13Refusals).map(([name, { inputs }]) => [`FA-13 ${name}`, inputs] as const),
  ["FA-13 widest (full upper bound)", fa13Widest.inputs],
  ["FA-13 dividends only", { ...fa13ConsolidationElimination.inputs, subsidiaryNetIncome: "0.00" }],
  [
    "FA-13 NCI-only loss",
    {
      ...fa13ConsolidationElimination.inputs,
      subsidiaryOpeningEquity: "10000000.03",
      subsidiaryNetIncome: "-0.01",
      subsidiaryDividends: "0.00",
      intraSales: "0.00",
      intraCost: "0.00",
      unsoldPercent: "0.00",
    },
  ],
  [
    "FA-13 widest loss, no dividends",
    widest({
      subsidiaryNetIncome: "-123456789.12",
      subsidiaryDividends: "0.00",
      intraCost: "0.00",
      unsoldPercent: "40.00",
    }),
  ],
  [
    "FA-13 widest loss with dividends",
    widest({
      subsidiaryNetIncome: "-123456789.12",
      subsidiaryDividends: "123456789.12",
      intraCost: "700000.00",
    }),
  ],
  [
    "FA-13 widest dividends only",
    widest({
      ownershipPercent: "50.01",
      subsidiaryNetIncome: "0.00",
      subsidiaryDividends: "123456789.12",
      intraCost: "0.00",
    }),
  ],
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
