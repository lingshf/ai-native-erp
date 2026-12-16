// FA-33 (FAMA-64, D1256): the held-for-sale sample shape. Every value is yuan with at most two
// places, as text. The textbook layer cannot import contracts, so these mirror
// contracts/held-for-sale-*.ts.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

/** Exactly the seven inputs, in Tab order. */
export interface HeldForSaleSampleInputs {
  readonly cost: string;
  readonly accumulatedDepreciation: string;
  readonly priorImpairment: string;
  readonly classificationFairValue: string;
  readonly classificationCostsToSell: string;
  readonly closingFairValue: string;
  readonly closingCostsToSell: string;
}

/** The two claims (D1256 ④). */
export interface HeldForSaleSampleClaims {
  readonly classification: "impaired" | "none";
  readonly remeasurement: "impairment" | "reversal" | "capped" | "none";
}

/** The result's keys in its order. */
export interface HeldForSaleExpectation {
  readonly status: "calculated";
  readonly bookValue: string;
  readonly classificationNet: string;
  readonly classificationImpairment: string;
  readonly carryingAmountAfterClassification: string;
  readonly closingNet: string;
  readonly closingImpairment: string;
  readonly reversal: string;
  readonly unrecognisedIncrease: string;
  readonly closingCarryingAmount: string;
  readonly impairmentAllowance: string;
  readonly claims: HeldForSaleSampleClaims;
}

export interface HeldForSaleContrast {
  readonly inputs: HeldForSaleSampleInputs;
  readonly expected: HeldForSaleExpectation;
}
export interface HeldForSaleScenario extends HeldForSaleContrast {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
}

/** One field-error or whole-set case: the inputs and every issue they raise, in order. */
export interface HeldForSaleIssueCase {
  readonly inputs: HeldForSaleSampleInputs;
  readonly issues: readonly string[];
}
