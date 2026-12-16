// FA-35 (FAMA-67, D1263): the error-correction sample shape. Every amount is yuan and every rate
// a percentage, with at most two places, as text. The textbook layer cannot import contracts, so
// these mirror contracts/error-correction-*.ts.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

/** Exactly the five inputs, in Tab order; the materiality is "yes", "no" or unchosen (""). */
export interface ErrorCorrectionSampleInputs {
  readonly material: string;
  readonly recordedExpense: string;
  readonly correctExpense: string;
  readonly taxRate: string;
  readonly reserveRate: string;
}

/** The two claims (D1263). */
export interface ErrorCorrectionSampleClaims {
  readonly method: "retrospective_restatement" | "current_period";
  readonly effect: "profit_overstated" | "profit_understated" | "none";
}

/** The result's keys in its order; the amounts are signed. */
export interface ErrorCorrectionExpectation {
  readonly status: "calculated";
  readonly expenseAdjustment: string;
  readonly taxExpenseReduction: string;
  readonly netProfitReduction: string;
  readonly surplusReserveReduction: string;
  readonly retainedEarningsReduction: string;
  readonly claims: ErrorCorrectionSampleClaims;
}

export interface ErrorCorrectionContrast {
  readonly inputs: ErrorCorrectionSampleInputs;
  readonly expected: ErrorCorrectionExpectation;
}
export interface ErrorCorrectionScenario extends ErrorCorrectionContrast {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
}

/** One field-error case: the inputs and every issue they raise, in Tab order. */
export interface ErrorCorrectionIssueCase {
  readonly inputs: ErrorCorrectionSampleInputs;
  readonly issues: readonly string[];
}
