import { fixed } from "./exact-decimal.ts";
import type { ExactLeaseLiability, ExactLeaseRow } from "./lease-liability-calc.ts";

// FAMA-32 (D1047): FA-14's shown layer, the result of the page, the HTTP route and the interpret
// context. Amounts are two-place strings of the exact layer's cents; keys and their order are D1047's.

export const leaseLiabilityAccounts = [
  "rightOfUseAsset",
  "leaseLiability",
  "bank",
  "financeCost",
] as const;
export type LeaseLiabilityAccount = (typeof leaseLiabilityAccounts)[number];
export const leaseLiabilitySteps = ["initialRecognition", "firstInterest", "firstPayment"] as const;
export type LeaseLiabilityStep = (typeof leaseLiabilitySteps)[number];

export interface LeaseLiabilityLine {
  readonly side: "debit" | "credit";
  readonly account: LeaseLiabilityAccount;
  readonly amount: string;
}
/** One preview entry; its lines balance and each amount is above zero. */
export interface LeaseLiabilityEntry {
  readonly step: LeaseLiabilityStep;
  readonly lines: readonly LeaseLiabilityLine[];
}
export interface LeaseScheduleRow {
  readonly period: number;
  readonly opening: string;
  readonly interest: string;
  readonly payment: string;
  readonly closing: string;
}
interface LeaseLiabilityHead {
  readonly status: "ok";
  readonly paidAtCommencement: string;
  readonly leaseLiability: string;
  readonly rightOfUseAsset: string;
  readonly totalInterest: string;
  readonly scheduleRows: number;
}
/** The full result: the page shows every row of the schedule. */
export interface LeaseLiabilityFigures extends LeaseLiabilityHead {
  readonly schedule: readonly LeaseScheduleRow[];
  readonly entries: readonly LeaseLiabilityEntry[];
}
/** The interpret context's `result`: rows 1, 2 and the last one only (D1047). */
export interface LeaseLiabilityContextResult extends LeaseLiabilityHead {
  readonly scheduleExcerpt: readonly LeaseScheduleRow[];
  readonly entries: readonly LeaseLiabilityEntry[];
}

/** Cents as a two-place amount: 1234n → "12.34"; zero never shows a minus sign. */
export const money = (cents: bigint) => fixed(cents, 2);

const shownRow = (row: ExactLeaseRow): LeaseScheduleRow => ({
  period: row.period,
  opening: money(row.opening),
  interest: money(row.interest),
  payment: money(row.payment),
  closing: money(row.closing),
});

type PlannedLine = readonly [LeaseLiabilityLine["side"], LeaseLiabilityAccount, bigint];

/** An entry of its non-zero lines, or none when every line is zero. */
function entryOf(step: LeaseLiabilityStep, planned: readonly PlannedLine[]) {
  const lines = planned
    .filter(([, , amount]) => amount !== 0n)
    .map(([side, account, amount]) => ({ side, account, amount: money(amount) }));
  return lines.length ? [{ step, lines }] : [];
}

/** The three preview entries in order: recognition, the first interest and the first payment. */
export function leaseLiabilityEntries(exact: ExactLeaseLiability): LeaseLiabilityEntry[] {
  const first = exact.schedule[0];
  const cashOut = exact.rightOfUseAsset - exact.leaseLiability;
  return [
    ...entryOf("initialRecognition", [
      ["debit", "rightOfUseAsset", exact.rightOfUseAsset],
      ["credit", "leaseLiability", exact.leaseLiability],
      ["credit", "bank", cashOut],
    ]),
    ...entryOf("firstInterest", [
      ["debit", "financeCost", first?.interest ?? 0n],
      ["credit", "leaseLiability", first?.interest ?? 0n],
    ]),
    ...entryOf("firstPayment", [
      ["debit", "leaseLiability", first?.payment ?? 0n],
      ["credit", "bank", first?.payment ?? 0n],
    ]),
  ];
}

/** The shown figures of exact ones. */
export function leaseLiabilityShown(exact: ExactLeaseLiability): LeaseLiabilityFigures {
  return {
    status: "ok",
    paidAtCommencement: money(exact.paidAtCommencement),
    leaseLiability: money(exact.leaseLiability),
    rightOfUseAsset: money(exact.rightOfUseAsset),
    totalInterest: money(exact.totalInterest),
    scheduleRows: exact.schedule.length,
    schedule: exact.schedule.map(shownRow),
    entries: leaseLiabilityEntries(exact),
  };
}

/** The context's excerpt: rows 1, 2 and the last; every row once when there are three or fewer. */
export function leaseLiabilityContextResult(
  figures: LeaseLiabilityFigures,
): LeaseLiabilityContextResult {
  const { schedule, entries, ...head } = figures;
  const scheduleExcerpt =
    schedule.length <= 3 ? schedule : [...schedule.slice(0, 2), ...schedule.slice(-1)];
  return { ...head, scheduleExcerpt: [...scheduleExcerpt], entries };
}
