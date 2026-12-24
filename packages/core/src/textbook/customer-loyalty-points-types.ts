// FA-45 (FAMA-92, D1347): the customer-loyalty-points sample shape. Amounts are yuan as text with
// at most two places, the rate a percentage and the points whole numbers. The textbook layer
// cannot import contracts, so these mirror contracts/customer-loyalty-points-*.ts.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

/** Exactly the eight inputs, in Tab order. */
export interface CustomerLoyaltyPointsSampleInputs {
  readonly contractPrice: string;
  readonly goodsStandalonePrice: string;
  readonly pointsGranted: string;
  readonly pointValue: string;
  readonly expectedRedemptionRate: string;
  readonly pointsRedeemed: string;
  readonly expectedTotalRedemption: string;
  readonly priorPointsRevenue: string;
}

/** The two claims (D1347 ⑤). */
export interface CustomerLoyaltyPointsSampleClaims {
  readonly allocation: "discounted" | "atStandalone" | "premium";
  readonly redemption: "none" | "partial" | "complete";
}

/** The result: its keys in their order, each amount to two places. */
export interface CustomerLoyaltyPointsExpectation {
  readonly status: "calculated";
  readonly pointsStandalonePrice: string;
  readonly standaloneTotal: string;
  readonly goodsAllocated: string;
  readonly pointsAllocated: string;
  readonly ratios: { readonly goods: string; readonly points: string };
  readonly cumulativeRevenue: string;
  readonly currentRevenue: string;
  readonly contractLiability: string;
  readonly claims: CustomerLoyaltyPointsSampleClaims;
}

export interface CustomerLoyaltyPointsContrast {
  readonly inputs: CustomerLoyaltyPointsSampleInputs;
  readonly expected: CustomerLoyaltyPointsExpectation;
}
export interface CustomerLoyaltyPointsScenario extends CustomerLoyaltyPointsContrast {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
}

/** One error case: the inputs and every issue they raise, in Tab order. */
export interface CustomerLoyaltyPointsIssueCase {
  readonly inputs: CustomerLoyaltyPointsSampleInputs;
  readonly issues: readonly string[];
}
