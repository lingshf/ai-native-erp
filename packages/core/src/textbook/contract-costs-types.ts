// FA-47 (FAMA-96, D1361): the contract costs sample shape. Amounts are yuan as text with at most
// two places and the months whole numbers. The textbook layer cannot import contracts, so these
// mirror contracts/contract-costs-*.ts.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

/** Exactly the eight inputs, in Tab order. */
export interface ContractCostsSampleInputs {
  readonly incrementalCost: string;
  readonly otherAcquisitionCost: string;
  readonly qualifyingFulfilmentCost: string;
  readonly otherFulfilmentCost: string;
  readonly amortisationMonths: string;
  readonly elapsedMonths: string;
  readonly remainingConsideration: string;
  readonly costsToCome: string;
}

/** The two claims (D1361 论断清单). */
export interface ContractCostsSampleClaims {
  readonly expedient: "applied" | "capitalised";
  readonly impairment: "nothingToTest" | "none" | "partial" | "full";
}

/** The result: the two tables' 18 values in their order, each to two places. */
export interface ContractCostsExpectation {
  readonly status: "calculated";
  readonly costsIncurredToObtain: string;
  readonly costsIncurredToFulfil: string;
  readonly expensedToObtain: string;
  readonly expensedToFulfil: string;
  readonly assetToObtain: string;
  readonly assetToFulfil: string;
  readonly monthlyToObtain: string;
  readonly monthlyToFulfil: string;
  readonly amortisedToObtain: string;
  readonly amortisedToFulfil: string;
  readonly carryingToObtain: string;
  readonly carryingToFulfil: string;
  readonly carryingTotal: string;
  readonly considerationLeft: string;
  readonly costsToComeShown: string;
  readonly difference: string;
  readonly impairmentLoss: string;
  readonly carryingAfter: string;
  readonly claims: ContractCostsSampleClaims;
}

export interface ContractCostsContrast {
  readonly inputs: ContractCostsSampleInputs;
  readonly expected: ContractCostsExpectation;
}
export interface ContractCostsScenario extends ContractCostsContrast {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
}

/** One error case: the inputs and every issue they raise, in Tab order. */
export interface ContractCostsIssueCase {
  readonly inputs: ContractCostsSampleInputs;
  readonly issues: readonly string[];
}
