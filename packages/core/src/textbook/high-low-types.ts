// MA-21 (FAMA-51, D1166): the high-low sample shape. Activities are whole numbers, costs decimal
// strings with two places, the forecast activity optional. The textbook layer cannot import
// contracts, so these mirror contracts/high-low.ts, -calc.ts and -claims.ts.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

export interface HighLowSampleInputs {
  readonly rows: readonly { readonly activity: string; readonly cost: string }[];
  readonly forecast: string | null;
}

type Sign = "positive" | "positiveRoundsToZero" | "zero" | "negativeRoundsToZero" | "negative";

/** The four claims, one value each (D1166 ③). */
export interface HighLowSampleClaims {
  readonly variable: Sign;
  readonly fixed: Sign;
  readonly extremes: "same" | "different";
  readonly prediction: "notEntered" | "withinRange" | "outsideRange";
}

interface HighLowSamplePoint {
  readonly row: number;
  readonly activity: string;
  readonly cost: string;
}

/** Exactly the keys of the result, in its order (D1166 ②). */
export interface HighLowExpectation {
  readonly status: "calculated";
  readonly high: HighLowSamplePoint;
  readonly low: HighLowSamplePoint;
  readonly variableRate: string;
  readonly fixedCost: string;
  readonly forecastCost: string | null;
  readonly claims: HighLowSampleClaims;
}
export interface HighLowContrast {
  readonly inputs: HighLowSampleInputs;
  readonly expected: HighLowExpectation;
}
export interface HighLowScenario {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
  readonly inputs: HighLowSampleInputs;
  readonly expected: HighLowExpectation;
}
