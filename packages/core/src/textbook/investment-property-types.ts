// FA-27 (FAMA-54, D1183): the investment property sample shape. Amounts are decimal strings with
// two places, the life a whole number of years. The textbook layer cannot import contracts, so
// these mirror contracts/investment-property.ts, -calc.ts and -claims.ts.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

/** The wire input; m is the number of fair values. */
export interface InvestmentPropertySampleInputs {
  readonly cost: string;
  readonly residual: string;
  readonly life: string;
  readonly fairValues: readonly string[];
}

/** The four claim keys, in the result's order (D1183 ③). */
export interface InvestmentPropertySampleClaims {
  readonly cumulative: "fvHigher" | "fvLower" | "equal";
  readonly fvLoss: "none" | "some";
  readonly firstLossYear: number | null;
  readonly lossYears: number;
}

/**
 * The hand-calculated facts of a result: each year's cost model depreciation, fair value change
 * and difference, the totals, both carrying amounts at the end of year m and the claims.
 */
export interface InvestmentPropertyExpectation {
  readonly depreciation: readonly string[];
  readonly changes: readonly string[];
  readonly differences: readonly string[];
  readonly totals: {
    readonly costDepreciation: string;
    readonly fairValueChange: string;
    readonly difference: string;
  };
  readonly end: { readonly costCarrying: string; readonly fairValue: string };
  readonly claims: InvestmentPropertySampleClaims;
}
export interface InvestmentPropertyContrast {
  readonly inputs: InvestmentPropertySampleInputs;
  readonly expected: InvestmentPropertyExpectation;
}
export interface InvestmentPropertyScenario {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
  readonly inputs: InvestmentPropertySampleInputs;
  readonly expected: InvestmentPropertyExpectation;
}
