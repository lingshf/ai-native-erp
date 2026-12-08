// FA-13 (FAMA-31, D1046): the consolidation-worksheet sample shape. Decimal strings, two places.
// The textbook layer cannot import contracts, so these mirror contracts/consolidation-elimination.ts
// and contracts/consolidation-elimination-figures.ts instead of importing them.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

export interface ConsolidationSampleInputs {
  readonly cost: string;
  readonly ownershipPercent: string;
  readonly subsidiaryOpeningEquity: string;
  readonly subsidiaryNetIncome: string;
  readonly subsidiaryDividends: string;
  readonly parentOwnIncome: string;
  readonly intraSales: string;
  readonly intraCost: string;
  readonly unsoldPercent: string;
}
export type ConsolidationSampleAccount =
  | "investment"
  | "investmentIncome"
  | "subsidiaryEquity"
  | "goodwill"
  | "nci"
  | "nciIncome"
  | "distributions"
  | "retainedEarnings"
  | "revenue"
  | "costOfSales"
  | "inventory";
export interface ConsolidationLineExpectation {
  readonly side: "debit" | "credit";
  readonly account: ConsolidationSampleAccount;
  readonly amount: string;
}
export interface ConsolidationEntryExpectation {
  readonly step:
    | "equityAdjustment"
    | "dividendAdjustment"
    | "investmentElimination"
    | "incomeElimination"
    | "intraSales"
    | "unrealizedProfit";
  readonly lines: readonly ConsolidationLineExpectation[];
}
/** Keys and order as the scope's `result` when the status is `ok`. */
export interface ConsolidationExpectation {
  readonly status: "ok";
  readonly shareOfNetAssets: string;
  readonly goodwill: string;
  readonly nciAtAcquisition: string;
  readonly incomeShare: string;
  readonly dividendShare: string;
  readonly adjustedInvestment: string;
  readonly costMethodIncome: string;
  readonly subsidiaryEndingEquity: string;
  readonly nciEnding: string;
  readonly nciIncome: string;
  readonly unrealizedProfit: string;
  readonly consolidatedNetIncome: string;
  readonly attributableToParent: string;
  readonly entries: readonly ConsolidationEntryExpectation[];
}
export type ConsolidationSetCode =
  | "bargain_purchase"
  | "intra_sale_at_loss"
  | "negative_subsidiary_equity";
/** The whole-set rules' refusal: every broken rule, in D1046's order. */
export interface ConsolidationInvalidExpectation {
  readonly status: "invalid";
  readonly issues: readonly { readonly path: readonly []; readonly code: ConsolidationSetCode }[];
}
export interface ConsolidationContrast {
  readonly inputs: ConsolidationSampleInputs;
  readonly expected: ConsolidationExpectation;
}
export interface ConsolidationRefusal {
  readonly inputs: ConsolidationSampleInputs;
  readonly expected: ConsolidationInvalidExpectation;
}
export interface ConsolidationScenario extends ConsolidationContrast {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
}
