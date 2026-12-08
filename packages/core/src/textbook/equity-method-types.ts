// FA-12 (FAMA-30, D1042): the equity-method sample shape. Decimal strings, two places. The
// textbook layer cannot import contracts, so these mirror contracts/equity-method.ts and
// contracts/equity-method-figures.ts instead of importing them.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

export interface EquityMethodSampleInputs {
  readonly cost: string;
  readonly investeeFairNetAssets: string;
  readonly ownershipPercent: string;
  readonly investeeNetIncome: string;
  readonly investeeOci: string;
  readonly investeeDividends: string;
}
export type EquityMethodSampleAccount =
  | "ltiCost"
  | "bank"
  | "nonOperatingIncome"
  | "ltiOci"
  | "oci"
  | "dividendsReceivable"
  | "ltiIncomeAdjustment"
  | "investmentIncome";
export interface EquityMethodEntryExpectation {
  readonly step: "acquisition" | "bargainGain" | "oci" | "dividends" | "netIncome";
  readonly debit: EquityMethodSampleAccount;
  readonly credit: EquityMethodSampleAccount;
  readonly amount: string;
}
/** Keys and order as the scope's `result` when the status is `ok`. */
export interface EquityMethodExpectation {
  readonly status: "ok";
  readonly shareOfFairValue: string;
  readonly goodwillEffect: "bargain" | "implicit" | "none";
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
  readonly entries: readonly EquityMethodEntryExpectation[];
}
/** The whole-set rule's refusal: OCI and dividends take the carrying amount below zero. */
export interface EquityMethodInvalidExpectation {
  readonly status: "invalid";
  readonly issues: readonly [
    { readonly path: readonly []; readonly code: "negative_before_income" },
  ];
}
export interface EquityMethodContrast {
  readonly inputs: EquityMethodSampleInputs;
  readonly expected: EquityMethodExpectation;
}
export interface EquityMethodScenario extends EquityMethodContrast {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
}
