import type {
  ExactDebtInvestment,
  ExactDebtRefusal,
  ExactDebtRow,
} from "./debt-investment-calc.ts";
import { RATE_SCALE } from "./effective-interest.ts";
import { fixed, roundedUnits } from "./exact-decimal.ts";

// FAMA-33 (D1055): FA-15's shown layer, the result of the page, the HTTP route and the interpret
// context. Amounts are two-place strings of the exact layer's cents and the rate a four-place
// percentage; keys and their order are D1055's. Neither k nor any exact fraction is shown.

export const debtInvestmentAccounts = [
  "debtInvestmentCost",
  "debtInvestmentAdjustment",
  "interestReceivable",
  "investmentIncome",
  "bank",
] as const;
export type DebtInvestmentAccount = (typeof debtInvestmentAccounts)[number];
export const debtInvestmentSteps = ["initialRecognition", "firstInterest", "firstCoupon"] as const;
export type DebtInvestmentStep = (typeof debtInvestmentSteps)[number];

export interface DebtInvestmentLine {
  readonly side: "debit" | "credit";
  readonly account: DebtInvestmentAccount;
  readonly amount: string;
}
/** One preview entry; its lines balance and each amount is above zero. */
export interface DebtInvestmentEntry {
  readonly step: DebtInvestmentStep;
  readonly lines: readonly DebtInvestmentLine[];
}
export interface DebtScheduleRow {
  readonly period: number;
  readonly opening: string;
  readonly interestIncome: string;
  readonly coupon: string;
  readonly amortisation: string;
  readonly closing: string;
}
interface DebtInvestmentHead {
  readonly status: "ok";
  readonly initialAmount: string;
  readonly interestAdjustment: string;
  readonly couponCash: string;
  readonly effectiveRatePercent: string;
  readonly totalInterestIncome: string;
  readonly scheduleRows: number;
}
/** The full result: the page shows every row of the schedule. */
export interface DebtInvestmentFigures extends DebtInvestmentHead {
  readonly schedule: readonly DebtScheduleRow[];
  readonly entries: readonly DebtInvestmentEntry[];
}
/** The interpret context's `result` when `ok`: rows 1, 2 and the last one only (D1055). */
export interface DebtInvestmentExcerpt extends DebtInvestmentHead {
  readonly scheduleExcerpt: readonly DebtScheduleRow[];
  readonly entries: readonly DebtInvestmentEntry[];
}
/** No effective rate in 0 %–100 % a period: exactly these four keys for either reason. */
export interface DebtInvestmentRefusal {
  readonly status: "invalid";
  readonly reason: ExactDebtRefusal["reason"];
  readonly initialAmount: string;
  readonly undiscountedCashFlows: string;
}
export type DebtInvestmentContextResult = DebtInvestmentExcerpt | DebtInvestmentRefusal;

/** Cents as a two-place amount: 1234n → "12.34"; zero never shows a minus sign. */
export const money = (cents: bigint) => fixed(cents, 2);

/** k / 10^18 as a percentage of four places, rounded half away from zero. */
export const ratePercent = (rateNumerator: bigint) =>
  fixed(roundedUnits(rateNumerator * 1_000_000n, RATE_SCALE), 4);

const shownRow = (row: ExactDebtRow): DebtScheduleRow => ({
  period: row.period,
  opening: money(row.opening),
  interestIncome: money(row.interestIncome),
  coupon: money(row.coupon),
  amortisation: money(row.amortisation),
  closing: money(row.closing),
});

type Side = DebtInvestmentLine["side"];
type PlannedLine = readonly [Side, DebtInvestmentAccount, bigint];

/** An entry of its non-zero lines in the planned order (debits first), or none when all are zero. */
function entryOf(step: DebtInvestmentStep, planned: readonly PlannedLine[]) {
  const lines = planned
    .filter(([, , amount]) => amount > 0n)
    .map(([side, account, amount]) => ({ side, account, amount: money(amount) }));
  return lines.length ? [{ step, lines }] : [];
}

const positive = (amount: bigint) => (amount > 0n ? amount : 0n);

/** The three preview entries in order: recognition, the first interest and the first coupon. */
export function debtInvestmentEntries(exact: ExactDebtInvestment): DebtInvestmentEntry[] {
  const first = exact.schedule[0] as ExactDebtRow;
  const face = exact.initialAmount - exact.interestAdjustment;
  const { interestAdjustment: premium } = exact;
  return [
    ...entryOf("initialRecognition", [
      ["debit", "debtInvestmentCost", face],
      ["debit", "debtInvestmentAdjustment", positive(premium)],
      ["credit", "debtInvestmentAdjustment", positive(-premium)],
      ["credit", "bank", exact.initialAmount],
    ]),
    ...entryOf("firstInterest", [
      ["debit", "interestReceivable", first.coupon],
      ["debit", "debtInvestmentAdjustment", positive(first.amortisation)],
      ["credit", "investmentIncome", first.interestIncome],
      ["credit", "debtInvestmentAdjustment", positive(-first.amortisation)],
    ]),
    ...entryOf("firstCoupon", [
      ["debit", "bank", first.coupon],
      ["credit", "interestReceivable", first.coupon],
    ]),
  ];
}

/** The shown figures of exact ones. */
export function debtInvestmentShown(exact: ExactDebtInvestment): DebtInvestmentFigures {
  return {
    status: "ok",
    initialAmount: money(exact.initialAmount),
    interestAdjustment: money(exact.interestAdjustment),
    couponCash: money(exact.couponCash),
    effectiveRatePercent: ratePercent(exact.rateNumerator),
    totalInterestIncome: money(exact.totalInterestIncome),
    scheduleRows: exact.schedule.length,
    schedule: exact.schedule.map(shownRow),
    entries: debtInvestmentEntries(exact),
  };
}

/** The shown refusal of an exact one. */
export const debtInvestmentRefused = (exact: ExactDebtRefusal): DebtInvestmentRefusal => ({
  status: "invalid",
  reason: exact.reason,
  initialAmount: money(exact.initialAmount),
  undiscountedCashFlows: money(exact.undiscountedCashFlows),
});

/** The context's result: rows 1, 2 and the last; every row once when there are three or fewer. */
export function debtInvestmentContextResult(
  result: DebtInvestmentFigures | DebtInvestmentRefusal,
): DebtInvestmentContextResult {
  if (result.status === "invalid") return result;
  const { schedule, entries, ...head } = result;
  const scheduleExcerpt =
    schedule.length <= 3 ? schedule : [...schedule.slice(0, 2), ...schedule.slice(-1)];
  return { ...head, scheduleExcerpt: [...scheduleExcerpt], entries };
}
