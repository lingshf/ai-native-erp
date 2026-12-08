// FA-16 (FAMA-34, D1059): the FVOCI debt-investment sample shape. Decimal strings, two places (the
// rate four). The textbook layer cannot import contracts, so these mirror contracts/fvoci-debt.ts
// and contracts/fvoci-debt-figures.ts; the bond's part reuses FA-15's sample types.
import type {
  DebtInvestmentRefusalExpectation,
  DebtInvestmentSampleInputs,
  DebtScheduleRowExpectation,
} from "./debt-investment-types.ts";
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

export interface FvociDebtSampleInputs extends DebtInvestmentSampleInputs {
  readonly disposalPeriod: string;
  readonly fairValues: readonly string[];
  readonly disposalPrice: string;
}
export type FvociDebtSampleAccount =
  | "fvociDebtCost"
  | "fvociDebtAdjustment"
  | "fvociDebtFairValueChange"
  | "interestReceivable"
  | "investmentIncome"
  | "bank"
  | "otherComprehensiveIncome";
export type FvociDebtSampleStep =
  | "initialRecognition"
  | "firstInterest"
  | "firstCoupon"
  | "firstFairValueChange"
  | "disposalFairValueChange"
  | "disposal"
  | "ociReclassification";
export interface FvociDebtLineExpectation {
  readonly side: "debit" | "credit";
  readonly account: FvociDebtSampleAccount;
  readonly amount: string;
}
export interface FvociDebtEntryExpectation {
  readonly step: FvociDebtSampleStep;
  readonly lines: readonly FvociDebtLineExpectation[];
}
export interface FvociDebtRowExpectation extends DebtScheduleRowExpectation {
  readonly fairValue: string;
  readonly fairValueChange: string;
  readonly accumulatedOci: string;
}
export interface FvociDebtDisposalExpectation {
  readonly period: number;
  readonly price: string;
  readonly amortisedCost: string;
  readonly carryingAmount: string;
  readonly ociReclassified: string;
  readonly totalGain: string;
}
/** Keys and order as `calculateFvociDebt`'s `ok` result (rows 1..d). */
export interface FvociDebtExpectation {
  readonly status: "ok";
  readonly initialAmount: string;
  readonly interestAdjustment: string;
  readonly couponCash: string;
  readonly effectiveRatePercent: string;
  readonly totalInterestIncome: string;
  readonly scheduleRows: number;
  readonly schedule: readonly FvociDebtRowExpectation[];
  readonly disposal: FvociDebtDisposalExpectation;
  readonly entries: readonly FvociDebtEntryExpectation[];
}
export interface FvociDebtContrast {
  readonly inputs: FvociDebtSampleInputs;
  readonly expected: FvociDebtExpectation;
}
export interface FvociDebtRefusalCase {
  readonly inputs: FvociDebtSampleInputs;
  readonly expected: DebtInvestmentRefusalExpectation;
}
export interface FvociDebtScenario extends FvociDebtContrast {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
}
