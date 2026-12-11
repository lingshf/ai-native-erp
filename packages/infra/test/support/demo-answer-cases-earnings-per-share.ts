import {
  type AiInterpretContext,
  calculateEarningsPerShare,
  type EarningsPerShareInput,
} from "@erp/core/application";
import { fa23Contrasts, fa23EarningsPerShare, fa23Largest } from "@erp/core/textbook";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// FAMA-46 (D1135, D990): the `earningsPerShare` scope's cases for the demo answer length guard:
// the sample, every contrast, case 10 (the widest context) and `fourTried`, where all four items
// enter the trials and two are excluded. AUDIT-07 (D1157) adds a rise, an exact no-change and the
// widest mix of both.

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

/** AUDIT-07 (D1157): C1 at 4.00 a share raises EPS after O1 (0.98 → 1.42): antidilutive. */
export const bondRaisesEps: EarningsPerShareInput = {
  ...fa23EarningsPerShare.inputs,
  convertibles: [{ interest: "8000000.00", taxRate: "0", shares: "2000000" }],
};
/** Profit 0.00: O1 adds shares for nothing and EPS stays 0.00 exactly: no effect. */
export const zeroEarningsOption: EarningsPerShareInput = {
  profit: "0.00",
  preferredDividends: "0.00",
  openingShares: "1000000",
  changes: [],
  options: [option],
  convertibles: [],
};
/** Profit 0.00 at the share limits: O1, O2 and C1 (no interest) leave EPS at 0, C2 raises it. */
export const zeroEarningsWidest: EarningsPerShareInput = {
  profit: "0.00",
  preferredDividends: "0.00",
  openingShares: "9999999999",
  changes: [],
  options: [
    { count: "9999999999", exercisePrice: "0.01", averagePrice: "999999999.99" },
    { count: "9999999999", exercisePrice: "0.01", averagePrice: "999999999.99" },
  ],
  convertibles: [
    { interest: "0.00", taxRate: "0", shares: "9999999999" },
    { interest: "999999999.99", taxRate: "0", shares: "1" },
  ],
};

/** AUDIT-11 (D1160) FA23-2: a loss with no options or bonds; nothing is tried. */
export const lossNoPotential: EarningsPerShareInput = {
  ...fa23Contrasts.noPotentialShares.inputs,
  profit: "-1150000.00",
  preferredDividends: "0.00",
};
/** AUDIT-11 (D1160): only O1, at its exercise price: one potential share, none dilutive. */
export const optionAtPriceOnly: EarningsPerShareInput = {
  ...fa23Contrasts.optionAtPrice.inputs,
  convertibles: [],
};
/** AUDIT-11 (D1160): the largest figures with no options or bonds, gain and loss. */
const largestNoPotential: EarningsPerShareInput = {
  ...fa23Largest.inputs,
  options: [],
  convertibles: [],
};
const largestLossNoPotential: EarningsPerShareInput = {
  ...largestNoPotential,
  profit: `-${largestNoPotential.profit}`,
  preferredDividends: "0.00",
};

const samples: readonly (readonly [string, EarningsPerShareInput])[] = [
  ["FA-23", fa23EarningsPerShare.inputs],
  ...Object.entries(fa23Contrasts).map(
    ([name, { inputs }]): readonly [string, EarningsPerShareInput] => [`FA-23 ${name}`, inputs],
  ),
  ["FA-23 largest", fa23Largest.inputs],
  ["FA-23 fourTried", fourTried],
  ["FA-23 bondRaisesEps", bondRaisesEps],
  ["FA-23 zeroEarningsOption", zeroEarningsOption],
  ["FA-23 zeroEarningsWidest", zeroEarningsWidest],
  ["FA-23 lossNoPotential", lossNoPotential],
  ["FA-23 optionAtPriceOnly", optionAtPriceOnly],
  ["FA-23 largest, no potential shares", largestNoPotential],
  ["FA-23 largest loss, no potential shares", largestLossNoPotential],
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
