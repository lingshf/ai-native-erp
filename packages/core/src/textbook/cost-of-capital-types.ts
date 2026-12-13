// MA-23 (FAMA-56, D1195): the cost-of-capital sample shape. Every value is a decimal string with
// at most two places; percentages are the percent itself. The textbook layer cannot import
// contracts, so these mirror contracts/cost-of-capital.ts, -calc.ts and -claims.ts.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

/** The ten inputs in Tab order. */
export interface CostOfCapitalSampleInputs {
  readonly riskFree: string;
  readonly beta: string;
  readonly marketReturn: string;
  readonly dividend: string;
  readonly price: string;
  readonly growth: string;
  readonly debtRate: string;
  readonly taxRate: string;
  readonly debtValue: string;
  readonly equityValue: string;
}

/** The two claims, one value each (D1195 ③). */
export interface CostOfCapitalSampleClaims {
  readonly debt: "absent" | "cheaper" | "notCheaper";
  readonly equityGap: "capmHigher" | "ddmHigher" | "equal";
}

/** Exactly the keys of the result, in its order (D1195 ②). */
export interface CostOfCapitalExpectation {
  readonly status: "calculated";
  readonly equityCapm: string;
  readonly equityDdm: string;
  readonly afterTaxDebt: string;
  readonly debtWeight: string;
  readonly equityWeight: string;
  readonly waccCapm: string;
  readonly waccDdm: string;
  readonly taxShield: string;
  readonly claims: CostOfCapitalSampleClaims;
}
export interface CostOfCapitalContrast {
  readonly inputs: CostOfCapitalSampleInputs;
  readonly expected: CostOfCapitalExpectation;
}
export interface CostOfCapitalScenario {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
  readonly inputs: CostOfCapitalSampleInputs;
  readonly expected: CostOfCapitalExpectation;
}

/** One field-error case: the change to the sample and every issue it raises, in Tab order. */
export interface CostOfCapitalFieldErrorCase {
  readonly change: Partial<CostOfCapitalSampleInputs>;
  readonly issues: readonly string[];
}
