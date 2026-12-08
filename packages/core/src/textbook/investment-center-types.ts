// MA-13 (FAMA-26, D1007): the investment-centre sample shape. Decimal strings, two decimals.
// The textbook layer cannot import contracts, so these mirror contracts/investment-center.ts and
// contracts/investment-center-figures.ts instead of importing them.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

export interface InvestmentCenterSampleInputs {
  readonly sales: string;
  readonly operatingIncome: string;
  readonly averageAssets: string;
  readonly requiredRate: string;
  readonly projectInvestment: string;
  readonly projectIncome: string;
}
interface Returns {
  readonly roi: string;
  readonly requiredReturn: string;
  readonly residualIncome: string;
}
type Verdict = "accept" | "reject";
/** Keys and order as the scope's `result`; percentages in percent, two places. */
export interface InvestmentCenterExpectation {
  readonly current: { readonly margin: string; readonly turnover: string } & Returns;
  readonly project: Returns | null;
  readonly after:
    | ({ readonly operatingIncome: string; readonly averageAssets: string } & Returns & {
          readonly roiChange: string;
          readonly residualIncomeChange: string;
        })
    | null;
  readonly decision: {
    readonly byRoi: Verdict;
    readonly byResidualIncome: Verdict;
    readonly goalConflict: boolean;
  } | null;
}
export interface InvestmentCenterInvalid {
  readonly status: "invalid";
  readonly issues: readonly { readonly field?: string; readonly code: string }[];
}
export interface InvestmentCenterContrast {
  readonly inputs: InvestmentCenterSampleInputs;
  readonly expected: InvestmentCenterExpectation | InvestmentCenterInvalid;
}
export interface InvestmentCenterScenario {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
  /** The page's fields and the `investmentCenter` scope's inputs, as decimal strings. */
  readonly inputs: InvestmentCenterSampleInputs;
  readonly expected: InvestmentCenterExpectation;
}
