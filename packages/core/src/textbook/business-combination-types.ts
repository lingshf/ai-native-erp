// FA-39 (FAMA-79, D1315): the business combination sample shape. Amounts are yuan and the share a
// percentage with at most two places, all as text; the combination type is one of two words. The
// textbook layer cannot import contracts, so these mirror contracts/business-combination-*.ts.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

/** Exactly the six inputs, in Tab order. */
export interface BusinessCombinationSampleInputs {
  readonly controlType: string;
  readonly consideration: string;
  readonly sharePercent: string;
  readonly bookNetAssets: string;
  readonly fairNetAssets: string;
  readonly sharePremium: string;
}

/** The two claims (D1315 ⑤). */
export interface BusinessCombinationSampleClaims {
  readonly controlType: "nonCommon" | "common";
  readonly consideration: "exceeds" | "notExceeds";
}

/** One line of the combination-date entry. */
export interface BusinessCombinationEntryExpectation {
  readonly side: "debit" | "credit";
  readonly account: "investment" | "cash" | "sharePremium" | "retainedEarnings";
  readonly amount: string;
}

/** The result's keys in its order; the other type's figures are null. */
export interface BusinessCombinationExpectation {
  readonly status: "calculated";
  readonly controlType: "nonCommon" | "common";
  readonly fairShare: string | null;
  readonly goodwill: string | null;
  readonly bargainGain: string | null;
  readonly nonControllingInterest: string | null;
  readonly bookShare: string | null;
  readonly difference: string | null;
  readonly premiumReduced: string | null;
  readonly retainedReduced: string | null;
  readonly premiumAdded: string | null;
  readonly entries: readonly BusinessCombinationEntryExpectation[];
  readonly claims: BusinessCombinationSampleClaims;
}

export interface BusinessCombinationContrast {
  readonly inputs: BusinessCombinationSampleInputs;
  readonly expected: BusinessCombinationExpectation;
}
export interface BusinessCombinationScenario extends BusinessCombinationContrast {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
}

/** One error case: the inputs and every issue they raise, in Tab order. */
export interface BusinessCombinationIssueCase {
  readonly inputs: BusinessCombinationSampleInputs;
  readonly issues: readonly string[];
}
