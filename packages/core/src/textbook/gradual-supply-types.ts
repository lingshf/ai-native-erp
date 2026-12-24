// MA-44 (FAMA-95, D1353): the gradual supply and make-or-buy sample shape. Costs, rates and shown
// values are text with at most two places; annual demand is whole. The textbook layer cannot
// import contracts, so these mirror contracts/gradual-supply-*.ts.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

/** Exactly the eight inputs, in Tab order: demand, then making, then buying. */
export interface GradualSupplySampleInputs {
  readonly annualDemand: string;
  readonly dailyUsage: string;
  readonly carryingRate: string;
  readonly setupCost: string;
  readonly makeUnitCost: string;
  readonly dailyOutput: string;
  readonly orderCost: string;
  readonly buyUnitPrice: string;
}

/** The buying column's shown values, top to bottom (it has no delivery days). */
export interface GradualSupplySampleBuy {
  readonly carryingCost: string;
  readonly lot: string;
  readonly peakStock: string;
  readonly averageStock: string;
  readonly lotsPerYear: string;
  readonly inventoryCost: string;
  readonly acquisitionCost: string;
  readonly totalCost: string;
}

/** The making column: the buying column's values and the days each lot is delivered over. */
export interface GradualSupplySampleMake extends GradualSupplySampleBuy {
  readonly deliveryDays: string;
}

/** The two claims (D1353 ⑤), each judged on exact values. */
export interface GradualSupplySampleClaims {
  readonly cheaper: "make" | "buy" | "same";
  readonly tradeOff: "yes" | "no";
}

/** What a case fixes: both columns and the claims. */
export interface GradualSupplyExpectation {
  readonly make: GradualSupplySampleMake;
  readonly buy: GradualSupplySampleBuy;
  readonly claims: GradualSupplySampleClaims;
}

export interface GradualSupplyContrast {
  readonly inputs: GradualSupplySampleInputs;
  readonly expected: GradualSupplyExpectation;
}
export interface GradualSupplyScenario extends GradualSupplyContrast {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
}

/** One error case: the inputs and every issue they raise, in Tab order. */
export interface GradualSupplyIssueCase {
  readonly inputs: GradualSupplySampleInputs;
  readonly issues: readonly string[];
}
