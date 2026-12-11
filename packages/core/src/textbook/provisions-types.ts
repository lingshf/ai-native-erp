// FA-24 (FAMA-48, D1141): the provisions sample shape. Amounts are decimal strings with two places,
// percentages decimal strings with at most two places, years a whole number. The textbook layer
// cannot import contracts, so these mirror contracts/provisions.ts and -calc.ts.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

export interface ProvisionOutcomeSample {
  readonly amount: string;
  readonly probability: string;
}
interface ProvisionCommonSample {
  readonly likelihood: string;
  readonly years: string;
  readonly rate: string;
  readonly reimbursement: string;
  readonly reimbursementCertainty: string;
}
export type ProvisionSampleInputs =
  | (ProvisionCommonSample & {
      readonly mode: "single" | "population";
      readonly outcomes: readonly ProvisionOutcomeSample[];
    })
  | (ProvisionCommonSample & {
      readonly mode: "range";
      readonly low: string;
      readonly high: string;
    });

/** Exactly the keys of the result (D1141 ④). */
export interface ProvisionExpectation {
  readonly status: "calculated";
  readonly classification: "recognise" | "disclose" | "none";
  readonly basis: "mostLikely" | "expectedValue" | "midpoint";
  readonly bestEstimate: string;
  readonly carrying: string;
  readonly firstYearInterest: string;
  readonly reimbursementAsset: string;
}
export interface ProvisionContrast {
  readonly inputs: ProvisionSampleInputs;
  readonly expected: ProvisionExpectation | { readonly status: "tie" };
}
export interface ProvisionScenario {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
  readonly inputs: ProvisionSampleInputs;
  readonly expected: ProvisionExpectation;
}
