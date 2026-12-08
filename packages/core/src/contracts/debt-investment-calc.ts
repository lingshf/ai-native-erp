import type { DebtInvestmentInputs } from "./debt-investment.ts";
import {
  type CashFlows,
  type CentsFraction,
  type EffectiveRateRefusal,
  effectiveRate,
  effectiveRateRefusal,
  hundredths,
  remainingValues,
  undiscountedSum,
} from "./effective-interest.ts";
import { roundedUnits } from "./exact-decimal.ts";

// FAMA-33 (D1055): FA-15's exact layer (a debt investment at amortised cost). The initial amount is
// the price plus transaction costs; the effective rate k / 10^18 is the largest that still prices the
// cash flows at or above it. Every closing balance rounds to the cent on its own (half away from
// zero) from the exact present value of the cash flows still to come; interest income is what the
// balances leave, so no rounding error carries over and the last period needs no plug.

/** One row of the schedule, in cents. */
export interface ExactDebtRow {
  readonly period: number;
  readonly opening: bigint;
  readonly interestIncome: bigint;
  readonly coupon: bigint;
  readonly amortisation: bigint;
  readonly closing: bigint;
}

/** Every figure in cents; k is the rate's numerator over 10^18. */
export interface ExactDebtInvestment {
  readonly status: "ok";
  readonly initialAmount: bigint;
  readonly interestAdjustment: bigint;
  readonly couponCash: bigint;
  readonly rateNumerator: bigint;
  /** `remainingValues[j]` is the exact value at k with j periods left; j = 0..n. */
  readonly remainingValues: readonly CentsFraction[];
  readonly schedule: readonly ExactDebtRow[];
  readonly totalInterestIncome: bigint;
}
/** A whole set no rate in 0 %–100 % a period can price. */
export interface ExactDebtRefusal {
  readonly status: "invalid";
  readonly reason: EffectiveRateRefusal;
  readonly initialAmount: bigint;
  readonly undiscountedCashFlows: bigint;
}

/** The initial amount (price plus transaction costs) and the cash flows of well-formed inputs. */
export function debtInvestmentMeasurement(inputs: DebtInvestmentInputs) {
  const face = hundredths(inputs.faceValue);
  const flows: CashFlows = {
    coupon: roundedUnits(face * hundredths(inputs.couponRatePercent), 10_000n),
    face,
    periods: Number(inputs.periods),
  };
  const initialAmount = hundredths(inputs.price) + hundredths(inputs.transactionCosts);
  return { flows, initialAmount };
}

/** Row i closes at the rounded present value of the n − i periods still to come; row 1 opens at C. */
export function debtSchedule(
  values: readonly CentsFraction[],
  coupon: bigint,
  initialAmount: bigint,
): ExactDebtRow[] {
  const periods = values.length - 1;
  const rows: ExactDebtRow[] = [];
  let opening = initialAmount;
  for (let period = 1; period <= periods; period += 1) {
    const { numerator, denominator } = values[periods - period] as CentsFraction;
    const closing = roundedUnits(numerator, denominator);
    const interestIncome = closing - opening + coupon;
    rows.push({
      period,
      opening,
      interestIncome,
      coupon,
      amortisation: interestIncome - coupon,
      closing,
    });
    opening = closing;
  }
  return rows;
}

/** The exact figures of well-formed inputs, or why no effective rate exists. */
export function debtInvestmentExact(
  inputs: DebtInvestmentInputs,
): ExactDebtInvestment | ExactDebtRefusal {
  const { flows, initialAmount } = debtInvestmentMeasurement(inputs);
  const reason = effectiveRateRefusal(flows, initialAmount);
  if (reason)
    return {
      status: "invalid",
      reason,
      initialAmount,
      undiscountedCashFlows: undiscountedSum(flows),
    };
  const rateNumerator = effectiveRate(flows, initialAmount);
  const values = remainingValues(flows, rateNumerator);
  const schedule = debtSchedule(values, flows.coupon, initialAmount);
  return {
    status: "ok",
    initialAmount,
    interestAdjustment: initialAmount - flows.face,
    couponCash: flows.coupon,
    rateNumerator,
    remainingValues: values,
    schedule,
    totalInterestIncome: schedule.reduce((sum, row) => sum + row.interestIncome, 0n),
  };
}
