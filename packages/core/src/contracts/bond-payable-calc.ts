import type { BondPayableInputs } from "./bond-payable.ts";
import { debtSchedule, type ExactDebtRow } from "./debt-investment-calc.ts";
import { type CentsFraction, hundredths, remainingValues } from "./effective-interest.ts";
import { roundedUnits } from "./exact-decimal.ts";

// FAMA-37 (D1077): FA-19's exact layer, a convertible bond from the issuer's side. The liability
// component is the coupons and face discounted at the market rate of a similar bond without the
// conversion right (FIN-1's `remainingValues`); the proceeds less it are the equity component.
// FIN-1's `debtSchedule` amortises the liability to the conversion period; its `interestIncome` is
// the issuer's interest expense. Whole cents; nothing is plugged.

/** A market rate of whole hundredths of a percent as k over 10^18: 5.00 % → 5 × 10^16. */
const RATE_PER_HUNDREDTH = 10n ** 14n;

export type BondPayableRefusalReason = "equity_not_positive" | "share_capital_exceeds";

/** The split and the conversion, which a refusal also reports. */
interface ExactBondSplit {
  readonly liabilityComponent: bigint;
  readonly equityComponent: bigint;
  readonly carryingAtConversion: bigint;
}
/** Every figure of a valid set, in cents; the schedule runs to the conversion period only. */
export interface ExactBondPayable extends ExactBondSplit {
  readonly status: "ok";
  readonly face: bigint;
  readonly proceeds: bigint;
  readonly couponCash: bigint;
  readonly rateNumerator: bigint;
  readonly interestAdjustment: bigint;
  readonly schedule: readonly ExactDebtRow[];
  readonly totalInterestExpense: bigint;
  readonly interestAdjustmentAtConversion: bigint;
  readonly shareCapital: bigint;
  readonly capitalReserve: bigint;
}
export interface ExactBondRefusal extends ExactBondSplit {
  readonly status: "invalid";
  readonly reason: BondPayableRefusalReason;
}

/** The coupon (rounded as FIN-1's measurement), the market rate's k and the remaining values. */
export function bondPayableValues(inputs: BondPayableInputs) {
  const face = hundredths(inputs.faceValue);
  const coupon = roundedUnits(face * hundredths(inputs.couponRatePercent), 10_000n);
  const rateNumerator = hundredths(inputs.marketRatePercent) * RATE_PER_HUNDREDTH;
  const periods = Number(inputs.periods);
  const values: CentsFraction[] = remainingValues({ coupon, face, periods }, rateNumerator);
  return { face, coupon, rateNumerator, values };
}

/** The liability at issue: the rounded value with every period still to come. */
export function liabilityAtIssue(values: readonly CentsFraction[]): bigint {
  const { numerator, denominator } = values[values.length - 1] as CentsFraction;
  return roundedUnits(numerator, denominator);
}

/** Why the set cannot be split and converted, in the order D1077 checks; undefined when it can. */
function refusalOf(equity: bigint, carrying: bigint, shareCapital: bigint) {
  if (equity <= 0n) return "equity_not_positive" as const;
  return shareCapital > carrying + equity ? ("share_capital_exceeds" as const) : undefined;
}

/** The exact figures of well-formed inputs whose conversion period is within the periods. */
export function bondPayableExact(inputs: BondPayableInputs): ExactBondPayable | ExactBondRefusal {
  const { face, coupon, rateNumerator, values } = bondPayableValues(inputs);
  const liability = liabilityAtIssue(values);
  const proceeds = hundredths(inputs.proceeds);
  const equity = proceeds - liability;
  const schedule = debtSchedule(values, coupon, liability).slice(
    0,
    Number(inputs.conversionPeriod),
  );
  const carrying = (schedule[schedule.length - 1] as ExactDebtRow).closing;
  const split = {
    liabilityComponent: liability,
    equityComponent: equity,
    carryingAtConversion: carrying,
  };
  const shareCapital = hundredths(inputs.shareCapital);
  const reason = refusalOf(equity, carrying, shareCapital);
  if (reason) return { status: "invalid", reason, ...split };
  return {
    status: "ok",
    ...split,
    face,
    proceeds,
    couponCash: coupon,
    rateNumerator,
    interestAdjustment: face - liability,
    schedule,
    totalInterestExpense: schedule.reduce((sum, row) => sum + row.interestIncome, 0n),
    interestAdjustmentAtConversion: face - carrying,
    shareCapital,
    capitalReserve: carrying + equity - shareCapital,
  };
}
