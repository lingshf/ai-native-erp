import { roundedUnits } from "./exact-decimal.ts";
import type { LeaseLiabilityInputs, LeaseTiming } from "./lease-liability.ts";

// FAMA-32 (D1047): FA-14's exact layer (a lessee's lease liability). Amounts are whole cents and the
// rate whole hundredths of a percent, so 1 + r is (10,000 + rate) / 10,000 and the present value of
// any number of the remaining payments is an exact fraction of cents. Every balance rounds to the
// cent on its own (half away from zero) from that fraction; interest is what the balances leave, so
// no rounding error carries from one period to the next and the last period needs no plug.

const RATE_BASE = 10_000n;

/**
 * A well-formed amount or percentage of at most two places as whole hundredths, keeping its sign.
 * Kept local like FA-12's (D1044): importing another page's copy splits a shared chunk out of it.
 */
export function hundredths(value: string): bigint {
  const negative = value.startsWith("-");
  const [integer = "0", fraction = ""] = (negative ? value.slice(1) : value).split(".");
  const size = BigInt(integer + fraction.padEnd(2, "0"));
  return negative ? -size : size;
}

/** An exact fraction of cents; the denominator is always above zero. */
export interface CentsFraction {
  readonly numerator: bigint;
  readonly denominator: bigint;
}

/** One row of the schedule, in cents: the i-th payment still unpaid at commencement. */
export interface ExactLeaseRow {
  readonly period: number;
  readonly opening: bigint;
  readonly interest: bigint;
  readonly payment: bigint;
  readonly closing: bigint;
}

/** Every figure in cents, except the present values. */
export interface ExactLeaseLiability {
  /** `presentValues[j]` is the exact present value of the last j unpaid payments; j = 0..m. */
  readonly presentValues: readonly CentsFraction[];
  readonly unpaidPeriods: number;
  readonly paidAtCommencement: bigint;
  readonly leaseLiability: bigint;
  readonly rightOfUseAsset: bigint;
  readonly schedule: readonly ExactLeaseRow[];
  readonly totalInterest: bigint;
}

/** The payment made on commencement and how many payments remain unpaid. */
export function commencement(payment: bigint, periods: number, timing: LeaseTiming) {
  return timing === "start"
    ? { paidAtCommencement: payment, unpaidPeriods: periods - 1 }
    : { paidAtCommencement: 0n, unpaidPeriods: periods };
}

/**
 * The exact present values of 0..count payments, one period apart, the first one period away:
 * PV(j) = (payment + PV(j − 1)) / (1 + r), so each is N / (10,000 + rate)^j over whole cents.
 */
export function presentValues(payment: bigint, rateHundredths: bigint, count: number) {
  const growth = RATE_BASE + rateHundredths;
  const values: CentsFraction[] = [{ numerator: 0n, denominator: 1n }];
  for (let j = 1; j <= count; j += 1) {
    const { numerator, denominator } = values[j - 1] as CentsFraction;
    values.push({
      numerator: RATE_BASE * (payment * denominator + numerator),
      denominator: denominator * growth,
    });
  }
  return values;
}

const cents = ({ numerator, denominator }: CentsFraction) => roundedUnits(numerator, denominator);

/** Row i closes at the rounded present value of the m − i payments still to come. */
export function amortisationSchedule(
  values: readonly CentsFraction[],
  payment: bigint,
): ExactLeaseRow[] {
  const unpaid = values.length - 1;
  const rows: ExactLeaseRow[] = [];
  let opening = cents(values[unpaid] as CentsFraction);
  for (let period = 1; period <= unpaid; period += 1) {
    const closing = cents(values[unpaid - period] as CentsFraction);
    rows.push({ period, opening, interest: closing - opening + payment, payment, closing });
    opening = closing;
  }
  return rows;
}

/** The exact figures of well-formed inputs. */
export function leaseLiabilityExact(inputs: LeaseLiabilityInputs): ExactLeaseLiability {
  const payment = hundredths(inputs.payment);
  const { paidAtCommencement, unpaidPeriods } = commencement(
    payment,
    Number(inputs.periods),
    inputs.timing as LeaseTiming,
  );
  const values = presentValues(payment, hundredths(inputs.ratePercent), unpaidPeriods);
  const leaseLiability = cents(values[unpaidPeriods] as CentsFraction);
  const schedule = amortisationSchedule(values, payment);
  return {
    presentValues: values,
    unpaidPeriods,
    paidAtCommencement,
    leaseLiability,
    rightOfUseAsset: leaseLiability + paidAtCommencement + hundredths(inputs.initialDirectCosts),
    schedule,
    totalInterest: schedule.reduce((sum, row) => sum + row.interest, 0n),
  };
}
