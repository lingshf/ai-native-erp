// FA-18 (FAMA-36, D1070): the three-stage impairment sample shape. Decimal strings, two places (the
// rate four). The textbook layer cannot import contracts, so these mirror
// contracts/expected-credit-loss.ts and -figures.ts; the bond's part reuses FA-15's sample types.
import type { DebtInvestmentSampleInputs } from "./debt-investment-types.ts";
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

export interface ExpectedCreditLossSampleAssessment {
  readonly stage: string;
  readonly expectedLoss: string;
}
export interface ExpectedCreditLossSampleInputs extends DebtInvestmentSampleInputs {
  readonly assessments: readonly ExpectedCreditLossSampleAssessment[];
}
export type ExpectedCreditLossSampleAccount =
  | "interestReceivable"
  | "debtInvestmentAdjustment"
  | "investmentIncome"
  | "lossAllowance"
  | "creditImpairmentLoss";
export type ExpectedCreditLossSampleStep =
  | "firstInterest"
  | "firstImpairment"
  | "lastInterest"
  | "lastImpairment";
export interface ExpectedCreditLossLineExpectation {
  readonly side: "debit" | "credit";
  readonly account: ExpectedCreditLossSampleAccount;
  readonly amount: string;
}
export interface ExpectedCreditLossEntryExpectation {
  readonly step: ExpectedCreditLossSampleStep;
  readonly lines: readonly ExpectedCreditLossLineExpectation[];
}
/** One period, keys and order as the contract's row. */
export interface ExpectedCreditLossRowExpectation {
  readonly period: number;
  readonly stage: number;
  readonly interestBasis: "grossCarrying" | "amortisedCost";
  readonly interestBasisAmount: string;
  readonly grossInterest: string;
  readonly interestIncome: string;
  readonly allowanceUnwinding: string;
  readonly expectedLoss: string;
  readonly impairment: string;
  readonly closingGross: string;
  readonly amortisedCost: string;
}
/** Keys and order as `calculateExpectedCreditLoss`'s `ok` result. */
export interface ExpectedCreditLossExpectation {
  readonly status: "ok";
  readonly initialAmount: string;
  readonly couponCash: string;
  readonly effectiveRatePercent: string;
  readonly assessmentRows: number;
  readonly rows: readonly ExpectedCreditLossRowExpectation[];
  readonly totalGrossInterest: string;
  readonly totalInterestIncome: string;
  readonly totalImpairment: string;
  readonly profitOrLoss: string;
  readonly closingGross: string;
  readonly closingLossAllowance: string;
  readonly closingAmortisedCost: string;
  readonly entries: readonly ExpectedCreditLossEntryExpectation[];
}
export interface ExpectedCreditLossContrast {
  readonly inputs: ExpectedCreditLossSampleInputs;
  readonly expected: ExpectedCreditLossExpectation;
}
export interface ExpectedCreditLossScenario extends ExpectedCreditLossContrast {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
}
