// FA-44 (FAMA-90, D1340): the variable-consideration sample shape. Amounts are yuan as text with
// at most two places and probabilities percentages. The textbook layer cannot import contracts,
// so these mirror contracts/variable-consideration-*.ts.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

/** Exactly the nine inputs, in Tab order. */
export interface VariableConsiderationSampleInputs {
  readonly fixedConsideration: string;
  readonly amount1: string;
  readonly probability1: string;
  readonly amount2: string;
  readonly probability2: string;
  readonly amount3: string;
  readonly probability3: string;
  readonly method: "expectedValue" | "mostLikely";
  readonly constraintAmount: string;
}

/** The two claims (D1340 ⑤). */
export interface VariableConsiderationSampleClaims {
  readonly constraint: "binding" | "notBinding";
  readonly methodGap: "expectedHigher" | "mostLikelyHigher" | "equal";
}

/** The result: its keys in their order, each figure to two places. */
export interface VariableConsiderationExpectation {
  readonly status: "calculated";
  readonly method: VariableConsiderationSampleInputs["method"];
  readonly weighted: {
    readonly outcome1: string;
    readonly outcome2: string;
    readonly outcome3: string;
  };
  readonly expectedValue: string;
  readonly mostLikely: string;
  readonly estimate: string;
  readonly included: string;
  readonly constrained: string;
  readonly transactionPrice: string;
  readonly gap: string;
  readonly claims: VariableConsiderationSampleClaims;
}

export interface VariableConsiderationContrast {
  readonly inputs: VariableConsiderationSampleInputs;
  readonly expected: VariableConsiderationExpectation;
}
export interface VariableConsiderationScenario extends VariableConsiderationContrast {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
}

/** One error case: the inputs and every issue they raise, in Tab order. */
export interface VariableConsiderationIssueCase {
  readonly inputs: VariableConsiderationSampleInputs;
  readonly issues: readonly string[];
}
