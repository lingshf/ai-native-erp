import {
  type AiInterpretContext,
  calculateEarningsPerShare,
  type EarningsPerShareInput,
} from "@erp/core/application";
import { fa23Contrasts, fa23EarningsPerShare, fa23Largest } from "@erp/core/textbook";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// FAMA-46 (D1135, D990): the `earningsPerShare` scope's cases for the demo answer length guard:
// the sample, every contrast, case 10 (the widest context) and `fourTried`, where all four items
// enter the trials and two are excluded.

const option = { count: "100000", exercisePrice: "5.00", averagePrice: "10.00" };
/** O1, O2 included (1.00 → 0.95 → 0.91); C1 (1.00 each) and C2 (2.00 each) both excluded. */
export const fourTried: EarningsPerShareInput = {
  profit: "1000000.00",
  preferredDividends: "0.00",
  openingShares: "1000000",
  changes: [],
  options: [option, option],
  convertibles: [
    { interest: "100000.00", taxRate: "0", shares: "100000" },
    { interest: "200000.00", taxRate: "0", shares: "100000" },
  ],
};

const samples: readonly (readonly [string, EarningsPerShareInput])[] = [
  ["FA-23", fa23EarningsPerShare.inputs],
  ...Object.entries(fa23Contrasts).map(
    ([name, { inputs }]): readonly [string, EarningsPerShareInput] => [`FA-23 ${name}`, inputs],
  ),
  ["FA-23 largest", fa23Largest.inputs],
  ["FA-23 fourTried", fourTried],
];

/** The context's result, recomputed as the scope does: no `status`. */
export function earningsPerShareResult(input: EarningsPerShareInput) {
  const calculated = calculateEarningsPerShare(input);
  if (calculated.status === "fieldIssues") throw new Error("FA-23 inputs are well-formed");
  const { status: _ok, ...result } = calculated;
  return result;
}

export const earningsPerShareAnswerCases: readonly AnswerCase[] = samples.map(([name, input]) => ({
  name,
  context: {
    scope: "earningsPerShare",
    teaching: true,
    language: "zh",
    input,
    result: earningsPerShareResult(input),
  } satisfies AiInterpretContext,
}));
