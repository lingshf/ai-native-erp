// FA-11 (FAMA-28, D1025): the deferred-tax sample shape. Decimal strings, two decimals. The textbook
// layer cannot import contracts, so these mirror contracts/deferred-tax.ts and
// contracts/deferred-tax-figures.ts instead of importing them.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

export type DeferredTaxSampleItem =
  | "receivable"
  | "inventory"
  | "fixedAsset"
  | "tradingFinancialAsset"
  | "provision";
export interface DeferredTaxSampleRow {
  readonly item: DeferredTaxSampleItem;
  readonly openingCarrying: string;
  readonly openingTaxBase: string;
  readonly closingCarrying: string;
  readonly closingTaxBase: string;
}
export interface DeferredTaxSampleInputs {
  readonly taxRate: string;
  readonly accountingProfit: string;
  readonly nonDeductibleExpenses: string;
  readonly exemptIncome: string;
  readonly items: readonly DeferredTaxSampleRow[];
}
export interface DeferredTaxDifferenceExpectation {
  readonly item: DeferredTaxSampleItem;
  readonly kind: "asset" | "liability";
  readonly openingDifference: string;
  readonly closingDifference: string;
}
export interface DeferredTaxRowExpectation extends DeferredTaxDifferenceExpectation {
  readonly openingAsset: string;
  readonly openingLiability: string;
  readonly closingAsset: string;
  readonly closingLiability: string;
}
export interface DeferredTaxMovementExpectation {
  readonly opening: string;
  readonly closing: string;
  readonly movement: string;
}
export type DeferredTaxSampleAccount =
  | "incomeTaxExpense"
  | "deferredTaxAsset"
  | "incomeTaxPayable"
  | "deferredTaxLiability";
export interface DeferredTaxJournalExpectation {
  readonly account: DeferredTaxSampleAccount;
  readonly debit: string;
  readonly credit: string;
}
/** Keys and order as the scope's `result` when the taxable income is not negative. */
export interface DeferredTaxExpectation {
  readonly status: "ok";
  readonly items: readonly DeferredTaxRowExpectation[];
  readonly taxableIncome: string;
  readonly currentTax: string;
  readonly deferredTaxAsset: DeferredTaxMovementExpectation;
  readonly deferredTaxLiability: DeferredTaxMovementExpectation;
  readonly deferredTax: string;
  readonly deferredEffect: "expense" | "benefit" | "zero";
  readonly incomeTaxExpense: string;
  readonly netProfit: string;
  readonly effectiveRate: string | null;
  readonly reconciliation: {
    readonly theoreticalExpense: string;
    readonly roundingDifference: string;
  };
  readonly journal: readonly DeferredTaxJournalExpectation[];
}
/** The three keys of a negative taxable income, and nothing else. */
export interface DeferredTaxLossExpectation {
  readonly status: "taxLoss";
  readonly items: readonly DeferredTaxDifferenceExpectation[];
  readonly taxableIncome: string;
}
export interface DeferredTaxContrast<
  E extends DeferredTaxExpectation | DeferredTaxLossExpectation = DeferredTaxExpectation,
> {
  readonly inputs: DeferredTaxSampleInputs;
  readonly expected: E;
}
export interface DeferredTaxScenario {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
  /** The page's fields and the `deferredTax` scope's inputs, as decimal strings. */
  readonly inputs: DeferredTaxSampleInputs;
  readonly expected: DeferredTaxExpectation;
}
