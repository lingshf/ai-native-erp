// FA-19 (FAMA-37, D1077): the convertible bond (issuer) sample shape. Decimal strings, two places
// (the market rate four). The textbook layer cannot import contracts, so these mirror
// contracts/bond-payable.ts and -figures.ts.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

export interface BondPayableSampleInputs {
  readonly faceValue: string;
  readonly couponRatePercent: string;
  readonly periods: string;
  readonly marketRatePercent: string;
  readonly proceeds: string;
  readonly conversionPeriod: string;
  readonly shareCapital: string;
}
export type BondPayableSampleAccount =
  | "bank"
  | "bondFace"
  | "bondAdjustment"
  | "otherEquityInstruments"
  | "financeCosts"
  | "interestPayable"
  | "shareCapital"
  | "capitalReserve";
export type BondPayableSampleStep = "issue" | "firstInterest" | "firstCoupon" | "conversion";
export interface BondPayableLineExpectation {
  readonly side: "debit" | "credit";
  readonly account: BondPayableSampleAccount;
  readonly amount: string;
}
export interface BondPayableEntryExpectation {
  readonly step: BondPayableSampleStep;
  readonly lines: readonly BondPayableLineExpectation[];
}
/** One period, keys and order as the contract's row. */
export interface BondPayableRowExpectation {
  readonly period: number;
  readonly opening: string;
  readonly interestExpense: string;
  readonly coupon: string;
  readonly amortisation: string;
  readonly closing: string;
}
/** Keys and order as `calculateBondPayable`'s `ok` result. */
export interface BondPayableExpectation {
  readonly status: "ok";
  readonly liabilityComponent: string;
  readonly equityComponent: string;
  readonly interestAdjustment: string;
  readonly couponCash: string;
  readonly marketRatePercent: string;
  readonly conversionPeriod: number;
  readonly scheduleRows: number;
  readonly schedule: readonly BondPayableRowExpectation[];
  readonly totalInterestExpense: string;
  readonly carryingAtConversion: string;
  readonly interestAdjustmentAtConversion: string;
  readonly shareCapital: string;
  readonly capitalReserve: string;
  readonly entries: readonly BondPayableEntryExpectation[];
}
/** Exactly the five keys of `calculateBondPayable`'s `invalid` result. */
export interface BondPayableRefusalExpectation {
  readonly status: "invalid";
  readonly reason: "equity_not_positive" | "share_capital_exceeds";
  readonly liabilityComponent: string;
  readonly equityComponent: string;
  readonly carryingAtConversion: string;
}
export interface BondPayableContrast {
  readonly inputs: BondPayableSampleInputs;
  readonly expected: BondPayableExpectation;
}
export interface BondPayableRefusalContrast {
  readonly inputs: BondPayableSampleInputs;
  readonly expected: BondPayableRefusalExpectation;
}
export interface BondPayableScenario extends BondPayableContrast {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
}
