// MA-42 (FAMA-91, D1341): the working capital financing sample shape. Amounts and ratios are text
// with at most two places. The textbook layer cannot import contracts, so these mirror
// contracts/working-capital-financing-*.ts.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

/** Exactly the six inputs, in Tab order: the three assets, then the three long-term sources. */
export interface WorkingCapitalFinancingSampleInputs {
  readonly longTermAssets: string;
  readonly stableCurrentAssets: string;
  readonly volatileCurrentAssets: string;
  readonly equity: string;
  readonly longTermDebt: string;
  readonly operatingCurrentLiabilities: string;
}

/** One point of the year (trough or peak): its five shown values. */
export interface WorkingCapitalFinancingSamplePoint {
  readonly operatingCurrentAssets: string;
  readonly totalAssets: string;
  readonly temporaryDebt: string;
  readonly idleFunds: string;
  readonly ratio: string;
}

/** The two claims (D1341), each judged on exact values. */
export interface WorkingCapitalFinancingSampleClaims {
  readonly strategy: "matching" | "conservative" | "aggressive";
  readonly peakBorrowing: "some" | "none";
}

/** What a case fixes: long-term sources, both points and the claims. */
export interface WorkingCapitalFinancingExpectation {
  readonly longTermSources: string;
  readonly trough: WorkingCapitalFinancingSamplePoint;
  readonly peak: WorkingCapitalFinancingSamplePoint;
  readonly claims: WorkingCapitalFinancingSampleClaims;
}

export interface WorkingCapitalFinancingContrast {
  readonly inputs: WorkingCapitalFinancingSampleInputs;
  readonly expected: WorkingCapitalFinancingExpectation;
}
export interface WorkingCapitalFinancingScenario extends WorkingCapitalFinancingContrast {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
}

/** One error case: the inputs and every issue they raise, in Tab order. */
export interface WorkingCapitalFinancingIssueCase {
  readonly inputs: WorkingCapitalFinancingSampleInputs;
  readonly issues: readonly string[];
}
