// FA-26 (FAMA-52, D1173): the asset-related government grant sample shape. Amounts are decimal
// strings with two places, the life a whole number of years. The textbook layer cannot import
// contracts, so these mirror contracts/government-grant.ts, -calc.ts and -claims.ts.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

export interface GovernmentGrantSampleInputs {
  readonly cost: string;
  readonly residual: string;
  readonly life: string;
  readonly grant: string;
}

/** The seven claim keys, in the result's order (D1173 ③). */
export interface GovernmentGrantSampleClaims {
  readonly effect: "sameEveryYear" | "roundingOnly";
  readonly coverage: "partial" | "full";
  readonly firstDifferentYear: number | null;
  readonly differentYears: number;
  readonly grossNegative: "none" | "rounding";
  readonly firstNegativeYear: number | null;
  readonly negativeYears: number;
}

/** One year's (or the totals') four columns, as the context sends them. */
export interface GovernmentGrantSampleColumns {
  readonly grossDepreciation: string;
  readonly release: string;
  readonly grossNet: string;
  readonly netDepreciation: string;
}

/**
 * The hand-calculated facts of a result: year 1, the totals, the number of years, every year
 * whose two methods differ (year and difference) and the claims.
 */
export interface GovernmentGrantExpectation {
  readonly firstYear: GovernmentGrantSampleColumns;
  readonly totals: GovernmentGrantSampleColumns;
  readonly years: number;
  readonly differences: readonly (readonly [year: number, difference: string])[];
  readonly claims: GovernmentGrantSampleClaims;
}
export interface GovernmentGrantContrast {
  readonly inputs: GovernmentGrantSampleInputs;
  readonly expected: GovernmentGrantExpectation;
}
export interface GovernmentGrantScenario {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
  readonly inputs: GovernmentGrantSampleInputs;
  readonly expected: GovernmentGrantExpectation;
}
