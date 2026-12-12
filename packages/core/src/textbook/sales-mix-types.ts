// MA-22 (FAMA-53, D1174): the sales-mix sample shape. Prices and costs are decimal strings with two
// places, the mix counts whole numbers, the target profit optional. The textbook layer cannot
// import contracts, so these mirror contracts/sales-mix.ts, -calc.ts and -claims.ts.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

export interface SalesMixSampleProduct {
  readonly price: string;
  readonly variableCost: string;
  readonly mix: string;
}
export interface SalesMixSampleInputs {
  readonly products: readonly SalesMixSampleProduct[];
  readonly fixedCosts: string;
  readonly targetProfit: string | null;
}

/** The four claims, one value each, and the products the margin claims name (D1174 ③). */
export interface SalesMixSampleClaims {
  readonly breakEven:
    | "positive"
    | "zeroFixed"
    | "flatLoss"
    | "growingLoss"
    | "everyVolume"
    | "onlyAtZero";
  readonly margins: "allPositive" | "someZero" | "someNegative";
  readonly ratio: "shown" | "roundsToZero" | "notApplicable";
  readonly target: "notEntered" | "entered" | "equalsBreakEven" | "unreachable";
  readonly zeroMarginProducts: readonly number[];
  readonly negativeMarginProducts: readonly number[];
}

export interface SalesMixSampleVolume {
  readonly composite: string;
  readonly units: readonly string[];
  readonly revenue: string;
}

/** Exactly the keys of the result, in its order (D1174 ②). */
export interface SalesMixExpectation {
  readonly status: "calculated";
  readonly margins: readonly string[];
  readonly compositeMargin: string;
  readonly compositePrice: string;
  readonly ratio: string | null;
  readonly breakEven: SalesMixSampleVolume | null;
  readonly target: SalesMixSampleVolume | null;
  readonly claims: SalesMixSampleClaims;
}
export interface SalesMixContrast {
  readonly inputs: SalesMixSampleInputs;
  readonly expected: SalesMixExpectation;
}
export interface SalesMixScenario {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
  readonly inputs: SalesMixSampleInputs;
  readonly expected: SalesMixExpectation;
}
