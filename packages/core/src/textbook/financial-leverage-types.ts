// MA-27 (FAMA-65, D1258): the financial-leverage sample shape. Amounts are yuan with at most two
// places, the tax rate a percentage, shares whole, all as text. The textbook layer cannot import
// contracts, so these mirror contracts/financial-leverage-*.ts.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

/** Exactly the eight inputs, in Tab order. */
export interface FinancialLeverageSampleInputs {
  readonly contributionMargin: string;
  readonly fixedOperatingCost: string;
  readonly existingInterest: string;
  readonly preferredDividend: string;
  readonly taxRate: string;
  readonly existingShares: string;
  readonly newShares: string;
  readonly newInterest: string;
}

/** The three claims (D1258 ④). */
export interface FinancialLeverageSampleClaims {
  readonly choice: "debt" | "equity" | "indifferent";
  readonly leverageDefined: "both" | "equityOnly" | "neither";
  readonly shownTie: "none" | "eps" | "ebit";
}

/** One plan's keys in the result's order; a leverage is null where it is not applicable. */
export interface FinancialLeverageSamplePlan {
  readonly interest: string;
  readonly shares: string;
  readonly eps: string;
  readonly financialLeverage: string | null;
  readonly totalLeverage: string | null;
}

/** The result's keys in its order. */
export interface FinancialLeverageExpectation {
  readonly status: "calculated";
  readonly ebit: string;
  readonly operatingLeverage: string;
  readonly indifferenceEbit: string;
  readonly indifferenceEps: string;
  readonly equityPlan: FinancialLeverageSamplePlan;
  readonly debtPlan: FinancialLeverageSamplePlan;
  readonly claims: FinancialLeverageSampleClaims;
}

export interface FinancialLeverageContrast {
  readonly inputs: FinancialLeverageSampleInputs;
  readonly expected: FinancialLeverageExpectation;
}
export interface FinancialLeverageScenario extends FinancialLeverageContrast {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
}

/** One field-error or whole-set case: the inputs and every issue they raise, in order. */
export interface FinancialLeverageIssueCase {
  readonly inputs: FinancialLeverageSampleInputs;
  readonly issues: readonly string[];
}
