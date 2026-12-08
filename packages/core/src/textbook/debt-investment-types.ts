// FA-15 (FAMA-33, D1055): the debt-investment sample shape. Decimal strings, two places (the rate
// four). The textbook layer cannot import contracts, so these mirror contracts/debt-investment.ts and
// contracts/debt-investment-figures.ts instead of importing them.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

export interface DebtInvestmentSampleInputs {
  readonly faceValue: string;
  readonly couponRatePercent: string;
  readonly periods: string;
  readonly price: string;
  readonly transactionCosts: string;
}
export type DebtInvestmentSampleAccount =
  | "debtInvestmentCost"
  | "debtInvestmentAdjustment"
  | "interestReceivable"
  | "investmentIncome"
  | "bank";
export interface DebtInvestmentLineExpectation {
  readonly side: "debit" | "credit";
  readonly account: DebtInvestmentSampleAccount;
  readonly amount: string;
}
export interface DebtInvestmentEntryExpectation {
  readonly step: "initialRecognition" | "firstInterest" | "firstCoupon";
  readonly lines: readonly DebtInvestmentLineExpectation[];
}
export interface DebtScheduleRowExpectation {
  readonly period: number;
  readonly opening: string;
  readonly interestIncome: string;
  readonly coupon: string;
  readonly amortisation: string;
  readonly closing: string;
}
/** Keys and order as `calculateDebtInvestment`'s `ok` result (the full schedule). */
export interface DebtInvestmentExpectation {
  readonly status: "ok";
  readonly initialAmount: string;
  readonly interestAdjustment: string;
  readonly couponCash: string;
  readonly effectiveRatePercent: string;
  readonly totalInterestIncome: string;
  readonly scheduleRows: number;
  readonly schedule: readonly DebtScheduleRowExpectation[];
  readonly entries: readonly DebtInvestmentEntryExpectation[];
}
/** Keys and order as the `invalid` result: exactly these four for either reason. */
export interface DebtInvestmentRefusalExpectation {
  readonly status: "invalid";
  readonly reason: "rate_below_zero" | "rate_above_limit";
  readonly initialAmount: string;
  readonly undiscountedCashFlows: string;
}
export interface DebtInvestmentContrast {
  readonly inputs: DebtInvestmentSampleInputs;
  readonly expected: DebtInvestmentExpectation;
  /** k of the effective rate k / 10^18, for the exact layer's tests only; never shown. */
  readonly rateNumerator?: bigint;
}
export interface DebtInvestmentRefusalCase {
  readonly inputs: DebtInvestmentSampleInputs;
  readonly expected: DebtInvestmentRefusalExpectation;
}
export interface DebtInvestmentScenario extends DebtInvestmentContrast {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
}
