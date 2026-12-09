import type {
  BondPayableRefusalReason,
  ExactBondPayable,
  ExactBondRefusal,
} from "./bond-payable-calc.ts";
import type { ExactDebtRow } from "./debt-investment-calc.ts";
import { money, ratePercent } from "./debt-investment-figures.ts";

// FAMA-37 (D1077): FA-19's shown layer, the result of the page and the interpret context. Amounts
// are two-place strings of the exact layer's cents, the market rate a four-place percentage; keys
// and their order are D1077's. `interestAdjustment` and `interestAdjustmentAtConversion` keep their
// sign: positive is a debit balance (a discount), negative a credit balance (a premium).

export const bondPayableAccounts = [
  "bank",
  "bondFace",
  "bondAdjustment",
  "otherEquityInstruments",
  "financeCosts",
  "interestPayable",
  "shareCapital",
  "capitalReserve",
] as const;
export type BondPayableAccount = (typeof bondPayableAccounts)[number];
export const bondPayableSteps = ["issue", "firstInterest", "firstCoupon", "conversion"] as const;
export type BondPayableStep = (typeof bondPayableSteps)[number];

export interface BondPayableLine {
  readonly side: "debit" | "credit";
  readonly account: BondPayableAccount;
  readonly amount: string;
}
/** One preview entry; its lines balance and each amount is above zero. */
export interface BondPayableEntry {
  readonly step: BondPayableStep;
  readonly lines: readonly BondPayableLine[];
}
/** One period of the liability's amortisation; exactly these six keys (D1077 ⑤). */
export interface BondPayableRow {
  readonly period: number;
  readonly opening: string;
  readonly interestExpense: string;
  readonly coupon: string;
  readonly amortisation: string;
  readonly closing: string;
}
interface BondPayableHead {
  readonly status: "ok";
  readonly liabilityComponent: string;
  readonly equityComponent: string;
  readonly interestAdjustment: string;
  readonly couponCash: string;
  readonly marketRatePercent: string;
  readonly conversionPeriod: number;
  readonly scheduleRows: number;
}
interface BondPayableConversion {
  readonly totalInterestExpense: string;
  readonly carryingAtConversion: string;
  readonly interestAdjustmentAtConversion: string;
  readonly shareCapital: string;
  readonly capitalReserve: string;
}
/** The page's result: periods 1..c and the four-step preview; keys in this order. */
export interface BondPayableFigures extends BondPayableHead, BondPayableConversion {
  readonly schedule: readonly BondPayableRow[];
  readonly entries: readonly BondPayableEntry[];
}
/** The context's `ok` result: rows 1, 2 and c, and the conversion entry alone (D1077 ⑤). */
export interface BondPayableExcerpt extends BondPayableHead, BondPayableConversion {
  readonly scheduleExcerpt: readonly BondPayableRow[];
  readonly conversionEntry: readonly BondPayableLine[];
}
/** A refusal: exactly these five keys; the amounts may exceed the inputs' cap. */
export interface BondPayableRefusal {
  readonly status: "invalid";
  readonly reason: BondPayableRefusalReason;
  readonly liabilityComponent: string;
  readonly equityComponent: string;
  readonly carryingAtConversion: string;
}
export type BondPayableContextResult = BondPayableExcerpt | BondPayableRefusal;

const shownRow = (row: ExactDebtRow): BondPayableRow => ({
  period: row.period,
  opening: money(row.opening),
  interestExpense: money(row.interestIncome),
  coupon: money(row.coupon),
  amortisation: money(row.amortisation),
  closing: money(row.closing),
});

type PlannedLine = readonly [BondPayableLine["side"], BondPayableAccount, bigint];
const positive = (amount: bigint) => (amount > 0n ? amount : 0n);

/** An entry of its non-zero lines in the planned order (debits first), or none when all are zero. */
function entryOf(step: BondPayableStep, planned: readonly PlannedLine[]): BondPayableEntry[] {
  const lines = planned
    .filter(([, , amount]) => amount > 0n)
    .map(([side, account, amount]) => ({ side, account, amount: money(amount) }));
  return lines.length ? [{ step, lines }] : [];
}

/** Issue: the cash against the face, the discount or premium and the equity component. */
const issueEntry = (exact: ExactBondPayable) =>
  entryOf("issue", [
    ["debit", "bank", exact.proceeds],
    ["debit", "bondAdjustment", positive(exact.interestAdjustment)],
    ["credit", "bondFace", exact.face],
    ["credit", "bondAdjustment", positive(-exact.interestAdjustment)],
    ["credit", "otherEquityInstruments", exact.equityComponent],
  ]);
/** Period 1's interest at the market rate: the coupon payable and the amortisation. */
const interestEntry = (first: ExactDebtRow) =>
  entryOf("firstInterest", [
    ["debit", "financeCosts", first.interestIncome],
    ["debit", "bondAdjustment", positive(-first.amortisation)],
    ["credit", "interestPayable", first.coupon],
    ["credit", "bondAdjustment", positive(first.amortisation)],
  ]);
const couponEntry = (first: ExactDebtRow) =>
  entryOf("firstCoupon", [
    ["debit", "interestPayable", first.coupon],
    ["credit", "bank", first.coupon],
  ]);
/** Conversion: the face, the equity and the adjustment left go to share capital and the reserve. */
const conversionEntry = (exact: ExactBondPayable) =>
  entryOf("conversion", [
    ["debit", "bondFace", exact.face],
    ["debit", "otherEquityInstruments", exact.equityComponent],
    ["debit", "bondAdjustment", positive(-exact.interestAdjustmentAtConversion)],
    ["credit", "bondAdjustment", positive(exact.interestAdjustmentAtConversion)],
    ["credit", "shareCapital", exact.shareCapital],
    ["credit", "capitalReserve", exact.capitalReserve],
  ]);

/** The four preview entries in order; an entry whose lines are all zero is left out. */
export function bondPayableEntries(exact: ExactBondPayable): BondPayableEntry[] {
  const first = exact.schedule[0] as ExactDebtRow;
  return [
    ...issueEntry(exact),
    ...interestEntry(first),
    ...couponEntry(first),
    ...conversionEntry(exact),
  ];
}

/** The shown figures of exact ones. */
export function bondPayableShown(exact: ExactBondPayable): BondPayableFigures {
  return {
    status: "ok",
    liabilityComponent: money(exact.liabilityComponent),
    equityComponent: money(exact.equityComponent),
    interestAdjustment: money(exact.interestAdjustment),
    couponCash: money(exact.couponCash),
    marketRatePercent: ratePercent(exact.rateNumerator),
    conversionPeriod: exact.schedule.length,
    scheduleRows: exact.schedule.length,
    schedule: exact.schedule.map(shownRow),
    totalInterestExpense: money(exact.totalInterestExpense),
    carryingAtConversion: money(exact.carryingAtConversion),
    interestAdjustmentAtConversion: money(exact.interestAdjustmentAtConversion),
    shareCapital: money(exact.shareCapital),
    capitalReserve: money(exact.capitalReserve),
    entries: bondPayableEntries(exact),
  };
}

/** The shown refusal of an exact one: exactly five keys. */
export const bondPayableRefused = (exact: ExactBondRefusal): BondPayableRefusal => ({
  status: "invalid",
  reason: exact.reason,
  liabilityComponent: money(exact.liabilityComponent),
  equityComponent: money(exact.equityComponent),
  carryingAtConversion: money(exact.carryingAtConversion),
});

/** The context's result: rows 1, 2 and c (every row once when c ≤ 3) and the conversion entry. */
export function bondPayableContextResult(
  result: BondPayableFigures | BondPayableRefusal,
): BondPayableContextResult {
  if (result.status === "invalid") return result;
  const { schedule: rows, entries } = result;
  const conversion = entries.find((entry) => entry.step === "conversion") as BondPayableEntry;
  return {
    status: "ok",
    liabilityComponent: result.liabilityComponent,
    equityComponent: result.equityComponent,
    interestAdjustment: result.interestAdjustment,
    couponCash: result.couponCash,
    marketRatePercent: result.marketRatePercent,
    conversionPeriod: result.conversionPeriod,
    scheduleRows: result.scheduleRows,
    scheduleExcerpt: rows.length <= 3 ? rows : [...rows.slice(0, 2), ...rows.slice(-1)],
    totalInterestExpense: result.totalInterestExpense,
    carryingAtConversion: result.carryingAtConversion,
    interestAdjustmentAtConversion: result.interestAdjustmentAtConversion,
    shareCapital: result.shareCapital,
    capitalReserve: result.capitalReserve,
    conversionEntry: conversion.lines,
  };
}
