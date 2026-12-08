// FA-17 (FAMA-35, D1068): the sample shape of one equity investment classified two ways. Decimal
// strings, two places. The textbook layer cannot import contracts, so these mirror
// contracts/fair-value-investment.ts and contracts/fair-value-investment-figures.ts.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

export interface FairValueInvestmentSampleInputs {
  readonly purchasePrice: string;
  readonly transactionCosts: string;
  readonly fairValues: readonly string[];
  readonly dividends: string;
  readonly disposalPrice: string;
}
export type FairValueInvestmentSampleStep =
  | "initialRecognition"
  | "firstFairValueChange"
  | "dividends"
  | "disposal"
  | "ociTransfer";
export type FairValueInvestmentSampleAccount =
  | "tradingAssetCost"
  | "tradingAssetFairValueChange"
  | "fairValueChangeGain"
  | "fvociEquityCost"
  | "fvociEquityFairValueChange"
  | "otherComprehensiveIncome"
  | "retainedEarnings"
  | "investmentIncome"
  | "bank";
export interface FairValueInvestmentLineExpectation {
  readonly side: "debit" | "credit";
  readonly account: FairValueInvestmentSampleAccount;
  readonly amount: string;
}
export interface FairValueInvestmentEntryExpectation {
  readonly step: FairValueInvestmentSampleStep;
  readonly lines: readonly FairValueInvestmentLineExpectation[];
}
export interface FairValueRowExpectation {
  readonly period: number;
  readonly fairValue: string;
  readonly fvtplChange: string;
  readonly fvociChange: string;
  readonly accumulatedOci: string;
}
export interface FvtplColumnExpectation {
  readonly initialAmount: string;
  readonly transactionCostExpense: string;
  readonly fairValueChangeTotal: string;
  readonly dividendIncome: string;
  readonly disposalGain: string;
  readonly investmentIncomeTotal: string;
  readonly profitOrLoss: string;
}
export interface FvociEquityColumnExpectation {
  readonly initialAmount: string;
  readonly ociTotal: string;
  readonly dividendIncome: string;
  readonly disposalDifference: string;
  readonly ociTransferred: string;
  readonly retainedEarnings: string;
  readonly profitOrLoss: string;
}
/** Keys and order as `calculateFairValueInvestment`'s result. */
export interface FairValueInvestmentExpectation {
  readonly fairValueRows: number;
  readonly schedule: readonly FairValueRowExpectation[];
  readonly fvtpl: FvtplColumnExpectation;
  readonly fvoci: FvociEquityColumnExpectation;
  readonly profitOrLossDifference: string;
  readonly fvtplEntries: readonly FairValueInvestmentEntryExpectation[];
  readonly fvociEntries: readonly FairValueInvestmentEntryExpectation[];
}
export interface FairValueInvestmentContrast {
  readonly inputs: FairValueInvestmentSampleInputs;
  readonly expected: FairValueInvestmentExpectation;
}
export interface FairValueInvestmentScenario extends FairValueInvestmentContrast {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
}
