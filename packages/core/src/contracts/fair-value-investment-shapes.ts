// FAMA-35 (D1068): FA-17's accounts, steps and result shapes; the figures are computed in
// fair-value-investment-figures.ts.

export const fvtplAccounts = [
  "tradingAssetCost",
  "tradingAssetFairValueChange",
  "fairValueChangeGain",
  "investmentIncome",
  "bank",
] as const;
export type FvtplAccount = (typeof fvtplAccounts)[number];
export const fvociEquityAccounts = [
  "fvociEquityCost",
  "fvociEquityFairValueChange",
  "otherComprehensiveIncome",
  "retainedEarnings",
  "investmentIncome",
  "bank",
] as const;
export type FvociEquityAccount = (typeof fvociEquityAccounts)[number];
export const fairValueInvestmentSteps = [
  "initialRecognition",
  "firstFairValueChange",
  "dividends",
  "disposal",
  "ociTransfer",
] as const;
export type FairValueInvestmentStep = (typeof fairValueInvestmentSteps)[number];

export interface InvestmentLine<Account extends string> {
  readonly side: "debit" | "credit";
  readonly account: Account;
  readonly amount: string;
}
/** One preview entry; its lines balance, debits first, and each amount is above zero. */
export interface InvestmentEntry<Account extends string> {
  readonly step: FairValueInvestmentStep;
  readonly lines: readonly InvestmentLine<Account>[];
}
export type FvtplEntry = InvestmentEntry<FvtplAccount>;
export type FvociEquityEntry = InvestmentEntry<FvociEquityAccount>;

/** One period's closing fair value, both columns' change and FVOCI's accumulated OCI. */
export interface FairValueRow {
  readonly period: number;
  readonly fairValue: string;
  readonly fvtplChange: string;
  readonly fvociChange: string;
  readonly accumulatedOci: string;
}
/** Exactly seven keys in this order (D1068). */
export interface FvtplColumn {
  readonly initialAmount: string;
  readonly transactionCostExpense: string;
  readonly fairValueChangeTotal: string;
  readonly dividendIncome: string;
  readonly disposalGain: string;
  readonly investmentIncomeTotal: string;
  readonly profitOrLoss: string;
}
/** Exactly seven keys in this order (D1068). */
export interface FvociEquityColumn {
  readonly initialAmount: string;
  readonly ociTotal: string;
  readonly dividendIncome: string;
  readonly disposalDifference: string;
  readonly ociTransferred: string;
  readonly retainedEarnings: string;
  readonly profitOrLoss: string;
}
/** The interpret context's `result`: rows 1, 2 and m only, no entries (D990). */
export interface FairValueInvestmentContextResult {
  readonly fairValueRows: number;
  readonly excerpt: readonly FairValueRow[];
  readonly fvtpl: FvtplColumn;
  readonly fvoci: FvociEquityColumn;
  readonly profitOrLossDifference: string;
}
/** The page's result: every row and both previews. There is no `status`: a valid set calculates. */
export interface FairValueInvestmentFigures {
  readonly fairValueRows: number;
  readonly schedule: readonly FairValueRow[];
  readonly fvtpl: FvtplColumn;
  readonly fvoci: FvociEquityColumn;
  readonly profitOrLossDifference: string;
  readonly fvtplEntries: readonly FvtplEntry[];
  readonly fvociEntries: readonly FvociEquityEntry[];
}

/** The inputs in cents, already valid. */
export interface InvestmentCents {
  readonly purchasePrice: bigint;
  readonly transactionCosts: bigint;
  readonly fairValues: readonly bigint[];
  readonly dividends: bigint;
  readonly disposalPrice: bigint;
}
