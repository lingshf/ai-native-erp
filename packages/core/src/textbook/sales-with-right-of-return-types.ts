// FA-46 (FAMA-94, D1352): the sales-with-right-of-return sample shape. Price and cost are yuan as
// text with at most two places, the rates percentages and the units whole numbers. The textbook
// layer cannot import contracts, so these mirror contracts/sales-with-right-of-return-*.ts.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

/** Exactly the six inputs, in Tab order. */
export interface SalesWithRightOfReturnSampleInputs {
  readonly quantitySold: string;
  readonly unitPrice: string;
  readonly unitCost: string;
  readonly expectedReturnRate: string;
  readonly revisedReturnRate: string;
  readonly unitsReturned: string;
}

/** The two claims (D1352 论断清单). */
export interface SalesWithRightOfReturnSampleClaims {
  readonly reestimate: "lower" | "unchanged" | "higher";
  readonly settlement: "fewer" | "asExpected" | "more";
}

/** The result: the two tables' 16 distinct values in their order, each to two places. */
export interface SalesWithRightOfReturnExpectation {
  readonly status: "calculated";
  readonly refundLiabilityAtSale: string;
  readonly returnAssetAtSale: string;
  readonly refundLiabilityChange: string;
  readonly returnAssetChange: string;
  readonly refundLiability: string;
  readonly returnAsset: string;
  readonly refundsPaid: string;
  readonly returnedGoodsCost: string;
  readonly refundLiabilityLeft: string;
  readonly returnAssetLeft: string;
  readonly revenueAtSale: string;
  readonly costAtSale: string;
  readonly revenueChange: string;
  readonly costChange: string;
  readonly cumulativeRevenue: string;
  readonly cumulativeCost: string;
  readonly claims: SalesWithRightOfReturnSampleClaims;
}

export interface SalesWithRightOfReturnContrast {
  readonly inputs: SalesWithRightOfReturnSampleInputs;
  readonly expected: SalesWithRightOfReturnExpectation;
}
export interface SalesWithRightOfReturnScenario extends SalesWithRightOfReturnContrast {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
}

/** One error case: the inputs and every issue they raise, in Tab order. */
export interface SalesWithRightOfReturnIssueCase {
  readonly inputs: SalesWithRightOfReturnSampleInputs;
  readonly issues: readonly string[];
}
