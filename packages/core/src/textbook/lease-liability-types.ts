// FA-14 (FAMA-32, D1047): the lease-liability sample shape. Decimal strings, two places. The
// textbook layer cannot import contracts, so these mirror contracts/lease-liability.ts and
// contracts/lease-liability-figures.ts instead of importing them.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

export interface LeaseLiabilitySampleInputs {
  readonly payment: string;
  readonly periods: string;
  readonly ratePercent: string;
  readonly timing: "end" | "start";
  readonly initialDirectCosts: string;
}
export type LeaseLiabilitySampleAccount =
  | "rightOfUseAsset"
  | "leaseLiability"
  | "bank"
  | "financeCost";
export interface LeaseLiabilityLineExpectation {
  readonly side: "debit" | "credit";
  readonly account: LeaseLiabilitySampleAccount;
  readonly amount: string;
}
export interface LeaseLiabilityEntryExpectation {
  readonly step: "initialRecognition" | "firstInterest" | "firstPayment";
  readonly lines: readonly LeaseLiabilityLineExpectation[];
}
export interface LeaseScheduleRowExpectation {
  readonly period: number;
  readonly opening: string;
  readonly interest: string;
  readonly payment: string;
  readonly closing: string;
}
/** Keys and order as `calculateLeaseLiability`'s `ok` result (the full schedule). */
export interface LeaseLiabilityExpectation {
  readonly status: "ok";
  readonly paidAtCommencement: string;
  readonly leaseLiability: string;
  readonly rightOfUseAsset: string;
  readonly totalInterest: string;
  readonly scheduleRows: number;
  readonly schedule: readonly LeaseScheduleRowExpectation[];
  readonly entries: readonly LeaseLiabilityEntryExpectation[];
}
export interface LeaseLiabilityContrast {
  readonly inputs: LeaseLiabilitySampleInputs;
  readonly expected: LeaseLiabilityExpectation;
}
export interface LeaseLiabilityScenario extends LeaseLiabilityContrast {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
}
