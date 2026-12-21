// FA-38 (FAMA-75, D1309): the lessor lease sample shape. Amounts are yuan and the rate a
// percentage with at most two places, the periods whole, all as text. The textbook layer cannot
// import contracts, so these mirror contracts/lessor-lease-*.ts.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

/** Exactly the five inputs, in Tab order. */
export interface LessorLeaseSampleInputs {
  readonly rent: string;
  readonly periods: string;
  readonly ratePercent: string;
  readonly unguaranteedResidual: string;
  readonly usefulLife: string;
}

/** The two claims (D1309 ⑥). */
export interface LessorLeaseSampleClaims {
  readonly term: "met" | "notMet";
  readonly presentValue: "met" | "notMet";
}

/**
 * The result's keys in its order, without the schedule (the sample's rows are `fa38Rows`); the
 * finance-lease figures are null for an operating lease.
 */
export interface LessorLeaseExpectation {
  readonly status: "calculated";
  readonly receiptsPresentValue: string;
  readonly fairValue: string;
  readonly classification: "finance" | "operating";
  readonly grossInvestment: string | null;
  readonly netInvestment: string | null;
  readonly unearnedFinanceIncome: string | null;
  readonly firstPeriodInterest: string | null;
  readonly totalRentalIncome: string;
  readonly claims: LessorLeaseSampleClaims;
}

/** One row of the finance-income schedule. */
export interface LessorLeaseRowExpectation {
  readonly period: number;
  readonly opening: string;
  readonly interest: string;
  readonly receipt: string;
  readonly closing: string;
}

export interface LessorLeaseContrast {
  readonly inputs: LessorLeaseSampleInputs;
  readonly expected: LessorLeaseExpectation;
}
export interface LessorLeaseScenario extends LessorLeaseContrast {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
}

/** One error case: the inputs and every issue they raise, in Tab order. */
export interface LessorLeaseIssueCase {
  readonly inputs: LessorLeaseSampleInputs;
  readonly issues: readonly string[];
}
