// FA-43 (FAMA-88, D1336): the sale-and-leaseback sample shape. Amounts are yuan as text with at
// most two places, the term whole years and the rate a percentage. The textbook layer cannot
// import contracts, so these mirror contracts/sale-leaseback-*.ts.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

/** Exactly the seven inputs, in Tab order. */
export interface SaleLeasebackSampleInputs {
  readonly transfer: "sale" | "notSale";
  readonly carryingAmount: string;
  readonly fairValue: string;
  readonly price: string;
  readonly annualRent: string;
  readonly term: string;
  readonly discountRate: string;
}

/** The two claims (D1336 ⑤). */
export interface SaleLeasebackSampleClaims {
  readonly pricing: "aboveFair" | "belowFair" | "atFair" | "notSale";
  readonly gainShare: "mostRecognized" | "mostDeferred" | "even" | "notSale";
}

/** A sale's result: its keys in their order, each figure to two places (the factor to four). */
export interface SaleLeasebackSaleExpectation {
  readonly status: "calculated";
  readonly transfer: "sale";
  readonly annuityFactor: string;
  readonly presentValue: string;
  readonly offMarketAmount: string;
  readonly marketValue: string;
  readonly rightOfUseAsset: string;
  readonly totalGain: string;
  readonly recognisedGain: string;
  readonly retainedGain: string;
  readonly leaseLiability: string;
  readonly extraFinancing: string;
  readonly entryTotal: string;
  readonly claims: SaleLeasebackSampleClaims;
}
/** Not a sale: the asset stays and the price received is a financial liability. */
export interface SaleLeasebackNotSaleExpectation {
  readonly status: "calculated";
  readonly transfer: "notSale";
  readonly financialLiability: string;
  readonly entryTotal: string;
  readonly claims: SaleLeasebackSampleClaims;
}
export type SaleLeasebackExpectation =
  | SaleLeasebackSaleExpectation
  | SaleLeasebackNotSaleExpectation;

export interface SaleLeasebackContrast {
  readonly inputs: SaleLeasebackSampleInputs;
  readonly expected: SaleLeasebackExpectation;
}
export interface SaleLeasebackScenario {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
  readonly inputs: SaleLeasebackSampleInputs;
  readonly expected: SaleLeasebackSaleExpectation;
}

/** One error case: the inputs and every issue they raise, in Tab order. */
export interface SaleLeasebackIssueCase {
  readonly inputs: SaleLeasebackSampleInputs;
  readonly issues: readonly string[];
}
