import {
  type AiInterpretContext,
  calculateDebtInvestment,
  type DebtInvestmentInputs,
  debtInvestmentContextResult,
} from "@erp/core/application";
import { fa15Contrasts, fa15DebtInvestment, fa15Refusals, fa15Widest } from "@erp/core/textbook";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// FAMA-33 (D1055, D990): the `debtInvestment` scope's cases for the demo answer length guard: the
// sample, contrasts 1 and 3, the negative-rate refusal (case 6), the widest context and the widest
// zero-coupon discount, whose extra no-coupon clause makes it the longest English answer, and #907
// review's two zero-coupon inputs (1195 → 1209 and 1222 → 1236 English characters before the fix).
const reviewZeroCoupon = (faceValue: string, price: string, transactionCosts: string) => ({
  ...fa15DebtInvestment.inputs,
  faceValue,
  price,
  transactionCosts,
  couponRatePercent: "0.00",
  periods: "5",
});

const samples: readonly (readonly [string, DebtInvestmentInputs])[] = [
  ["FA-15", fa15DebtInvestment.inputs],
  ["FA-15 premium", fa15Contrasts.premium.inputs],
  ["FA-15 zeroCoupon", fa15Contrasts.zeroCoupon.inputs],
  ["FA-15 belowZero", fa15Refusals.belowZero.inputs],
  ["FA-15 widest", fa15Widest.inputs],
  [
    "FA-15 widestZeroCoupon",
    {
      ...fa15Widest.inputs,
      faceValue: "999999999.99",
      price: "199999999.99",
      transactionCosts: "199999999.99",
      couponRatePercent: "0.00",
      periods: "59",
    },
  ],
  ["FA-15 review zeroCoupon", reviewZeroCoupon("999999.99", "900000.00", "10000.00")],
  ["FA-15 review zeroCoupon wide", reviewZeroCoupon("999999999.99", "900000000.00", "10000000.00")],
];

/** The context's result, recomputed as the scope does; every sample is well-formed. */
export function debtInvestmentResult(inputs: DebtInvestmentInputs) {
  const calculated = calculateDebtInvestment(inputs);
  if (calculated.status === "fieldIssues") throw new Error("FA-15 samples are always well-formed");
  return debtInvestmentContextResult(calculated);
}

export const debtInvestmentAnswerCases: readonly AnswerCase[] = samples.map(([name, inputs]) => ({
  name,
  context: {
    scope: "debtInvestment",
    teaching: true,
    language: "zh",
    inputs,
    result: debtInvestmentResult(inputs),
  } satisfies AiInterpretContext,
}));
