// MA-24 (FAMA-57, D1213): the economic value added sample shape. Every value is a decimal string
// with at most two places; amounts are yuan and percentages the percent itself. The textbook
// layer cannot import contracts, so these mirror contracts/economic-value-added.ts, -calc.ts and
// -claims.ts.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

/** The eight inputs in Tab order. */
export interface EconomicValueAddedSampleInputs {
  readonly netProfit: string;
  readonly interest: string;
  readonly rdAdjust: string;
  readonly taxRate: string;
  readonly equity: string;
  readonly debt: string;
  readonly construction: string;
  readonly costRate: string;
}

/** The two claims, one value each (D1213 ③). */
export interface EconomicValueAddedSampleClaims {
  readonly value: "created" | "breakEven" | "destroyed";
  readonly profit: "profitable" | "notProfitable";
}

/** Exactly the keys of the result, in its order (D1213 ②). */
export interface EconomicValueAddedExpectation {
  readonly status: "calculated";
  readonly adjustment: string;
  readonly nopat: string;
  readonly capital: string;
  readonly charge: string;
  readonly eva: string;
  readonly roic: string | null;
  readonly claims: EconomicValueAddedSampleClaims;
}
export interface EconomicValueAddedContrast {
  readonly inputs: EconomicValueAddedSampleInputs;
  readonly expected: EconomicValueAddedExpectation;
}
export interface EconomicValueAddedScenario {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
  readonly inputs: EconomicValueAddedSampleInputs;
  readonly expected: EconomicValueAddedExpectation;
}

/** One field-error case: the inputs and every issue they raise, in Tab order. */
export interface EconomicValueAddedFieldErrorCase {
  readonly change: Partial<EconomicValueAddedSampleInputs>;
  readonly issues: readonly string[];
}
