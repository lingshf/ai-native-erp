// FAMA-37 (D1077): shared helpers for the FA-19 core tests — FIN-1's own schedule as the
// reference, and every invariant of one `ok` result.
import { expect } from "vitest";
import {
  type BondPayableFigures,
  type BondPayableInputs,
  bondPayableSteps,
  calculateBondPayable,
} from "@erp/core/contracts/bond-payable";
import { debtSchedule } from "../../src/contracts/debt-investment-calc.ts";
import { hundredths, remainingValues } from "../../src/contracts/effective-interest.ts";
import { roundedUnits } from "../../src/contracts/exact-decimal.ts";

export const cents = (text: string) => BigInt(text.replace(".", ""));
export const ok = (inputs: BondPayableInputs): BondPayableFigures => {
  const result = calculateBondPayable(inputs);
  if (result.status !== "ok") throw new Error(JSON.stringify(result));
  return result;
};
const sumOf = (rows: readonly object[], key: string) =>
  rows.reduce((sum, row) => sum + cents((row as Record<string, string>)[key] as string), 0n);
const shown = (value: bigint) => {
  const digits = (value < 0n ? -value : value).toString().padStart(3, "0");
  return `${value < 0n ? "-" : ""}${digits.slice(0, -2)}.${digits.slice(-2)}`;
};

/** FIN-1's whole schedule for the inputs, straight from `remainingValues` and `debtSchedule`. */
export function finOneSchedule(inputs: BondPayableInputs) {
  const face = hundredths(inputs.faceValue);
  const coupon = roundedUnits(face * hundredths(inputs.couponRatePercent), 10_000n);
  const flows = { coupon, face, periods: Number(inputs.periods) };
  const values = remainingValues(flows, hundredths(inputs.marketRatePercent) * 10n ** 14n);
  const last = values[values.length - 1];
  if (!last) throw new Error("no values");
  return debtSchedule(values, coupon, roundedUnits(last.numerator, last.denominator)).map((r) => ({
    period: r.period,
    opening: shown(r.opening),
    interestExpense: shown(r.interestIncome),
    coupon: shown(coupon),
    amortisation: shown(r.closing - r.opening),
    closing: shown(r.closing),
  }));
}

/** The balanced, positive lines, debits first, and the steps in D1077's order. */
function expectEntries(result: BondPayableFigures) {
  const order = result.entries.map(({ step }) => bondPayableSteps.indexOf(step));
  expect(order).toEqual([...order].sort((a, b) => a - b));
  expect(new Set(order).size).toBe(order.length);
  for (const { lines } of result.entries) {
    const side = (s: string) =>
      sumOf(
        lines.filter((l) => l.side === s),
        "amount",
      );
    expect(side("debit")).toBe(side("credit"));
    expect(lines.findIndex((l) => l.side === "credit")).toBe(
      lines.filter((l) => l.side === "debit").length,
    );
    for (const { amount } of lines) expect(cents(amount) > 0n).toBe(true);
  }
}

/** Every invariant of D1077 §calculation for one `ok` result. */
export function expectInvariants(inputs: BondPayableInputs, result: BondPayableFigures) {
  const [face, liability, equity, carrying, remaining, share, reserve] = [
    inputs.faceValue,
    result.liabilityComponent,
    result.equityComponent,
    result.carryingAtConversion,
    result.interestAdjustmentAtConversion,
    result.shareCapital,
    result.capitalReserve,
  ].map(cents) as bigint[];
  const c = Number(inputs.conversionPeriod);
  expect(liability + equity).toBe(cents(inputs.proceeds));
  expect(carrying + remaining).toBe(face);
  expect(result.scheduleRows).toBe(c);
  expect(result.schedule).toEqual(finOneSchedule(inputs).slice(0, c));
  for (const row of result.schedule)
    expect(cents(row.closing)).toBe(
      cents(row.opening) + cents(row.interestExpense) - cents(row.coupon),
    );
  if (c === Number(inputs.periods)) expect(carrying).toBe(face);
  const total = cents(result.totalInterestExpense);
  expect(total).toBe(sumOf(result.schedule, "interestExpense"));
  expect(total).toBe(carrying - liability + BigInt(c) * cents(result.couponCash));
  expect(face + equity).toBe(remaining + share + reserve);
  expectEntries(result);
}
