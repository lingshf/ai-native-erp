import type { DeferralMethod } from "@erp/core/contracts/deferral-schedule";

// FG32-A §5 (D1197): the one allocation rule. Periods are the calendar months from the start
// date's month to the end date's month; each takes the floor of its exact share of the total,
// and the cents left over go one each to the largest remainders, the earlier period on a tie.
// Shares are computed in BigInt: total × weight can pass 2^53 (case 6).

/** One period of a schedule: its month, ACT days inside the range, weight and amount. */
export interface DeferralSlot {
  readonly seq: number;
  readonly period: string;
  readonly days: number;
  readonly weight: number;
  readonly amountMinor: number;
}

const monthIndex = (date: string) => Number(date.slice(0, 4)) * 12 + Number(date.slice(5, 7)) - 1;
const pad = (value: number, width: number) => String(value).padStart(width, "0");
const periodOf = (index: number) => `${pad(Math.floor(index / 12), 4)}-${pad((index % 12) + 1, 2)}`;
const daysInMonth = (index: number) =>
  new Date(Date.UTC(Math.floor(index / 12), (index % 12) + 1, 0)).getUTCDate();

/** The number of calendar months the range touches, both ends included. */
export const deferralMonthCount = (startDate: string, endDate: string) =>
  monthIndex(endDate) - monthIndex(startDate) + 1;

/** §5 ⑥: a period's journal is dated the last day of its month. */
export const periodEndDate = (period: string) =>
  `${period}-${pad(daysInMonth(monthIndex(`${period}-01`)), 2)}`;

/** Each month of the range with the ACT days of it that fall inside `[startDate, endDate]`. */
export function deferralMonths(startDate: string, endDate: string) {
  const first = monthIndex(startDate);
  const last = monthIndex(endDate);
  return Array.from({ length: last - first + 1 }, (_, offset) => {
    const index = first + offset;
    const from = index === first ? Number(startDate.slice(8, 10)) : 1;
    const to = index === last ? Number(endDate.slice(8, 10)) : daysInMonth(index);
    return { period: periodOf(index), days: to - from + 1 };
  });
}

/**
 * Split `total` by `weights`: floors of the exact shares, then one unit each to the largest
 * remainders, ties to the earlier index. The parts always sum to `total`.
 */
export function largestRemainder(total: bigint, weights: readonly bigint[]): bigint[] {
  const sum = weights.reduce((acc, weight) => acc + weight, 0n);
  const shares = weights.map((weight) => ({
    floor: (total * weight) / sum,
    rest: (total * weight) % sum,
  }));
  let left = total - shares.reduce((acc, share) => acc + share.floor, 0n);
  const order = shares
    .map((share, index) => ({ rest: share.rest, index }))
    .sort((a, b) => (a.rest === b.rest ? a.index - b.index : a.rest > b.rest ? -1 : 1));
  const parts = shares.map((share) => share.floor);
  for (const { index } of order) {
    if (left === 0n) break;
    parts[index] = (parts[index] ?? 0n) + 1n;
    left -= 1n;
  }
  return parts;
}

/** §5: every period of a valid range (1–120 months, start ≤ end) with its amount. */
export function splitDeferral(
  totalMinor: number,
  method: DeferralMethod,
  startDate: string,
  endDate: string,
): DeferralSlot[] {
  const months = deferralMonths(startDate, endDate);
  const weights = months.map((month) => (method === "daily" ? month.days : 1));
  const parts = largestRemainder(BigInt(totalMinor), weights.map(BigInt));
  return months.map((month, index) => ({
    seq: index + 1,
    period: month.period,
    days: month.days,
    weight: weights[index] ?? 1,
    amountMinor: Number(parts[index] ?? 0n),
  }));
}
