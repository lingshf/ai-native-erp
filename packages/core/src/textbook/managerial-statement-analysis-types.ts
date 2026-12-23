// MA-41 (FAMA-89, D1337): the managerial statement analysis sample shape. Amounts, percentages,
// the turnover and the leverage are text with at most two places. The textbook layer cannot
// import contracts, so these mirror contracts/managerial-statement-analysis-*.ts.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

/** Exactly the ten inputs, in Tab order: the prior year's five, then this year's. */
export interface ManagerialStatementAnalysisSampleInputs {
  readonly priorRevenue: string;
  readonly priorOperatingProfit: string;
  readonly priorInterest: string;
  readonly priorNetOperatingAssets: string;
  readonly priorNetDebt: string;
  readonly currentRevenue: string;
  readonly currentOperatingProfit: string;
  readonly currentInterest: string;
  readonly currentNetOperatingAssets: string;
  readonly currentNetDebt: string;
}

/** One year's shown values: equity and net profit, then the DuPont table's eight ratios. */
export interface ManagerialStatementAnalysisSampleYear {
  readonly equity: string;
  readonly netProfit: string;
  readonly operatingMargin: string;
  readonly turnover: string;
  readonly returnOnNetOperatingAssets: string;
  readonly interestRate: string;
  readonly spread: string;
  readonly leverage: string;
  readonly leverageContribution: string;
  readonly returnOnEquity: string;
}

/** The two claims (D1337), each judged on exact values. */
export interface ManagerialStatementAnalysisSampleClaims {
  readonly spread: "positive" | "negative" | "zero";
  readonly mainDriver: "operating" | "interestRate" | "leverage" | "tie";
}

/** What a case fixes: both years, the substitution's two middle steps, the effects, the claims. */
export interface ManagerialStatementAnalysisExpectation {
  readonly prior: ManagerialStatementAnalysisSampleYear;
  readonly current: ManagerialStatementAnalysisSampleYear;
  /** F1 and F2, percentages. */
  readonly steps: { readonly afterOperating: string; readonly afterInterestRate: string };
  /** The three effects and the change in ROE, in percentage points. */
  readonly effects: {
    readonly operating: string;
    readonly interestRate: string;
    readonly leverage: string;
    readonly total: string;
  };
  readonly claims: ManagerialStatementAnalysisSampleClaims;
}

export interface ManagerialStatementAnalysisContrast {
  readonly inputs: ManagerialStatementAnalysisSampleInputs;
  readonly expected: ManagerialStatementAnalysisExpectation;
}
export interface ManagerialStatementAnalysisScenario extends ManagerialStatementAnalysisContrast {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
}

/** One error case: the inputs and every issue they raise, in Tab order. */
export interface ManagerialStatementAnalysisIssueCase {
  readonly inputs: ManagerialStatementAnalysisSampleInputs;
  readonly issues: readonly string[];
}
