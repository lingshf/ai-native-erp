import { fixed } from "./exact-decimal.ts";
import type { ExactEquityMethod, GoodwillEffect } from "./equity-method-calc.ts";

// FAMA-30 (D1042): FA-12's shown layer, the result JSON of the page, the HTTP route and the
// interpret context. Amounts are two-place strings of the exact layer's cents; keys and their order
// are D1042's.

export const equityMethodAccounts = [
  "ltiCost",
  "bank",
  "nonOperatingIncome",
  "ltiOci",
  "oci",
  "dividendsReceivable",
  "ltiIncomeAdjustment",
  "investmentIncome",
] as const;
export type EquityMethodAccount = (typeof equityMethodAccounts)[number];
export const equityMethodSteps = [
  "acquisition",
  "bargainGain",
  "oci",
  "dividends",
  "netIncome",
] as const;
export type EquityMethodStep = (typeof equityMethodSteps)[number];
/** One preview entry; the amount is always above zero, a negative share swaps the two sides. */
export interface EquityMethodEntry {
  readonly step: EquityMethodStep;
  readonly debit: EquityMethodAccount;
  readonly credit: EquityMethodAccount;
  readonly amount: string;
}
export interface EquityMethodFigures {
  readonly status: "ok";
  readonly shareOfFairValue: string;
  readonly goodwillEffect: GoodwillEffect;
  readonly bargainGain: string;
  readonly implicitGoodwill: string;
  readonly initialCarrying: string;
  readonly ociShare: string;
  readonly dividendShare: string;
  readonly carryingBeforeIncome: string;
  readonly incomeShare: string;
  readonly recognizedIncome: string;
  readonly unrecognizedLoss: string;
  readonly endingCarrying: string;
  readonly components: {
    readonly cost: string;
    readonly incomeAdjustment: string;
    readonly oci: string;
  };
  readonly profitImpact: string;
  readonly costMethod: { readonly carrying: string; readonly investmentIncome: string };
  readonly entries: readonly EquityMethodEntry[];
}

/** Cents as a two-place amount: -1234n → "-12.34"; zero never shows a minus sign. */
export const money = (cents: bigint) => fixed(cents, 2);

/** The five entries in order; a zero amount is left out and a negative one swaps the sides. */
export function equityMethodEntries(figures: ExactEquityMethod): EquityMethodEntry[] {
  const planned: [EquityMethodStep, EquityMethodAccount, EquityMethodAccount, bigint][] = [
    ["acquisition", "ltiCost", "bank", figures.costMethod.carrying],
    ["bargainGain", "ltiCost", "nonOperatingIncome", figures.bargainGain],
    ["oci", "ltiOci", "oci", figures.ociShare],
    ["dividends", "dividendsReceivable", "ltiIncomeAdjustment", figures.dividendShare],
    ["netIncome", "ltiIncomeAdjustment", "investmentIncome", figures.recognizedIncome],
  ];
  return planned
    .filter(([, , , amount]) => amount !== 0n)
    .map(([step, debit, credit, amount]) =>
      amount > 0n
        ? { step, debit, credit, amount: money(amount) }
        : { step, debit: credit, credit: debit, amount: money(-amount) },
    );
}

/** The shown figures of exact ones whose carrying before income is not negative. */
export function equityMethodShown(exact: ExactEquityMethod): EquityMethodFigures {
  const { components, costMethod } = exact;
  return {
    status: "ok",
    shareOfFairValue: money(exact.shareOfFairValue),
    goodwillEffect: exact.goodwillEffect,
    bargainGain: money(exact.bargainGain),
    implicitGoodwill: money(exact.implicitGoodwill),
    initialCarrying: money(exact.initialCarrying),
    ociShare: money(exact.ociShare),
    dividendShare: money(exact.dividendShare),
    carryingBeforeIncome: money(exact.carryingBeforeIncome),
    incomeShare: money(exact.incomeShare),
    recognizedIncome: money(exact.recognizedIncome),
    unrecognizedLoss: money(exact.unrecognizedLoss),
    endingCarrying: money(exact.endingCarrying),
    components: {
      cost: money(components.cost),
      incomeAdjustment: money(components.incomeAdjustment),
      oci: money(components.oci),
    },
    profitImpact: money(exact.profitImpact),
    costMethod: {
      carrying: money(costMethod.carrying),
      investmentIncome: money(costMethod.investmentIncome),
    },
    entries: equityMethodEntries(exact),
  };
}
