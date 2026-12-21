// MA-32 (FAMA-73, D1299): the enterprise valuation sample shape. Amounts are yuan and rates
// percentages with at most two places, all as text. The textbook layer cannot import contracts,
// so these mirror contracts/enterprise-valuation-*.ts.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

/** Exactly the six inputs, in Tab order. */
export interface EnterpriseValuationSampleInputs {
  readonly fcf1: string;
  readonly fcf2: string;
  readonly fcf3: string;
  readonly wacc: string;
  readonly growthRate: string;
  readonly netDebt: string;
}

/** The two claims (D1299 ⑤). */
export interface EnterpriseValuationSampleClaims {
  readonly terminal: "dominant" | "notDominant";
  readonly equity: "positive" | "nonPositive";
}

/** The result's keys in its order; every amount is signed. */
export interface EnterpriseValuationExpectation {
  readonly status: "calculated";
  readonly presentValue1: string;
  readonly presentValue2: string;
  readonly presentValue3: string;
  readonly forecastPresentValue: string;
  readonly terminalValue: string;
  readonly terminalPresentValue: string;
  readonly entityValue: string;
  readonly equityValue: string;
  readonly claims: EnterpriseValuationSampleClaims;
}

export interface EnterpriseValuationContrast {
  readonly inputs: EnterpriseValuationSampleInputs;
  readonly expected: EnterpriseValuationExpectation;
}
export interface EnterpriseValuationScenario extends EnterpriseValuationContrast {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
}

/** One error case: the inputs and every issue they raise, in Tab order. */
export interface EnterpriseValuationIssueCase {
  readonly inputs: EnterpriseValuationSampleInputs;
  readonly issues: readonly string[];
}
