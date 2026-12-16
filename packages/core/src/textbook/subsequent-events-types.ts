// FA-34 (FAMA-66, D1261): the subsequent-events sample shape. Every amount is yuan and every rate
// a percentage, with at most two places, as text. The textbook layer cannot import contracts, so
// these mirror contracts/subsequent-events-*.ts.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

/** Exactly the five inputs, in Tab order; the condition is "yes", "no" or unchosen (""). */
export interface SubsequentEventsSampleInputs {
  readonly conditionExisted: string;
  readonly recognisedProvision: string;
  readonly settlement: string;
  readonly taxRate: string;
  readonly reserveRate: string;
}

/** The two claims (D1261 ④). */
export interface SubsequentEventsSampleClaims {
  readonly classification: "adjusting" | "non_adjusting";
  readonly effect: "loss_increase" | "loss_decrease" | "none";
}

/** The result's keys in its order; the amounts are signed. */
export interface SubsequentEventsExpectation {
  readonly status: "calculated";
  readonly lossAdjustment: string;
  readonly taxExpenseReduction: string;
  readonly netProfitReduction: string;
  readonly surplusReserveReduction: string;
  readonly retainedEarningsReduction: string;
  readonly claims: SubsequentEventsSampleClaims;
}

export interface SubsequentEventsContrast {
  readonly inputs: SubsequentEventsSampleInputs;
  readonly expected: SubsequentEventsExpectation;
}
export interface SubsequentEventsScenario extends SubsequentEventsContrast {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
}

/** One field-error case: the inputs and every issue they raise, in Tab order. */
export interface SubsequentEventsIssueCase {
  readonly inputs: SubsequentEventsSampleInputs;
  readonly issues: readonly string[];
}
