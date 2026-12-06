import type { BadDebtAllowanceInputs } from "./bad-debt-allowance.ts";
import { fixed, roundedUnits } from "./exact-decimal.ts";

// FAMA-18 (D944 ④–⑥): the exact layer of FA-7 and the one rounding step of each shown figure. The
// allowance is the sum of the exact losses, so it may differ from the sum of the shown losses.
// Every figure but the ratio is a decimal: n over a power of ten, so sums only align the scales.
// It needs only exact-decimal, the rounding chunk every teaching route already shares; borrowing
// MA-8's ratio helpers would split them out of MA-8's route (D695).

/** An exact value `n / d`; `d` is positive, and a power of ten except in `allowanceRatio`. */
export interface Ratio {
  readonly n: bigint;
  readonly d: bigint;
}

const ZERO: Ratio = { n: 0n, d: 1n };

/** A well-formed decimal string that may carry a minus sign, exactly. */
function decimal(value: string): Ratio {
  const [integer = "0", fraction = ""] = value.split(".");
  return { n: BigInt(integer + fraction), d: 10n ** BigInt(fraction.length) };
}

/** `a + sign × b` over the larger of two powers of ten. */
function plus(a: Ratio, b: Ratio, sign = 1n): Ratio {
  const d = a.d >= b.d ? a.d : b.d;
  return { n: a.n * (d / a.d) + sign * b.n * (d / b.d), d };
}
const sub = (a: Ratio, b: Ratio) => plus(a, b, -1n);
const sum = (values: readonly Ratio[]) => values.reduce((total, value) => plus(total, value), ZERO);
/** Two places, rounded half away from zero, no separators. */
const money = (a: Ratio) => fixed(roundedUnits(a.n * 100n, a.d), 2);
export interface BadDebtAllowanceExact {
  /** Each bucket's balance × rate ÷ 100, in the order given. */
  readonly losses: readonly Ratio[];
  readonly totalReceivables: Ratio;
  readonly requiredAllowance: Ratio;
  readonly existingAllowance: Ratio;
  /** Required less existing: positive is a provision, negative a reversal. */
  readonly adjustment: Ratio;
  readonly netReceivables: Ratio;
  /** Required ÷ total receivables × 100; undefined when there are no receivables. */
  readonly allowanceRatio: Ratio | undefined;
}

/** The exact figures of well-formed inputs; nothing is rounded here (D904 ①). */
export function badDebtAllowanceExact(inputs: BadDebtAllowanceInputs): BadDebtAllowanceExact {
  const balances = inputs.buckets.map(({ balance }) => decimal(balance));
  const losses = inputs.buckets.map((bucket, index) => {
    const [balance, rate] = [balances[index] ?? ZERO, decimal(bucket.rate)];
    return { n: balance.n * rate.n, d: balance.d * rate.d * 100n };
  });
  const totalReceivables = sum(balances);
  const requiredAllowance = sum(losses);
  const existingAllowance = decimal(inputs.existingAllowance);
  return {
    losses,
    totalReceivables,
    requiredAllowance,
    existingAllowance,
    adjustment: sub(requiredAllowance, existingAllowance),
    netReceivables: sub(totalReceivables, requiredAllowance),
    allowanceRatio:
      totalReceivables.n === 0n
        ? undefined
        : {
            n: requiredAllowance.n * totalReceivables.d * 100n,
            d: requiredAllowance.d * totalReceivables.n,
          },
  };
}

export interface BadDebtBucketShown {
  readonly label: string;
  readonly balance: string;
  readonly rate: string;
  readonly estimatedLoss: string;
}
export interface BadDebtAdjustment {
  readonly direction: "provision" | "reversal" | "none";
  /** Never negative: a reversal shows its size. */
  readonly amount: string;
}
export type BadDebtAllowanceRatio =
  | { readonly status: "value"; readonly value: string }
  | { readonly status: "notApplicable"; readonly reason: "noReceivables" };
/** The keys and their order are fixed by the task book (FAMA-18 `result`). */
export interface BadDebtAllowanceFigures {
  readonly status: "value";
  readonly buckets: readonly BadDebtBucketShown[];
  readonly totalReceivables: string;
  readonly requiredAllowance: string;
  readonly existingAllowance: string;
  readonly adjustment: BadDebtAdjustment;
  readonly netReceivables: string;
  readonly allowanceRatio: BadDebtAllowanceRatio;
}

function adjustmentOf(adjustment: Ratio): BadDebtAdjustment {
  const sign = adjustment.n;
  if (sign === 0n) return { direction: "none", amount: money(ZERO) };
  if (sign > 0n) return { direction: "provision", amount: money(adjustment) };
  return { direction: "reversal", amount: money({ n: -adjustment.n, d: adjustment.d }) };
}

/** Every figure of FA-7, each rounded once to two places, half away from zero. */
export function badDebtAllowanceFigures(inputs: BadDebtAllowanceInputs): BadDebtAllowanceFigures {
  const exact = badDebtAllowanceExact(inputs);
  return {
    status: "value",
    buckets: inputs.buckets.map((bucket, index) => ({
      label: bucket.label,
      balance: money(decimal(bucket.balance)),
      rate: money(decimal(bucket.rate)),
      estimatedLoss: money(exact.losses[index] ?? ZERO),
    })),
    totalReceivables: money(exact.totalReceivables),
    requiredAllowance: money(exact.requiredAllowance),
    existingAllowance: money(exact.existingAllowance),
    adjustment: adjustmentOf(exact.adjustment),
    netReceivables: money(exact.netReceivables),
    allowanceRatio: exact.allowanceRatio
      ? { status: "value", value: money(exact.allowanceRatio) }
      : { status: "notApplicable", reason: "noReceivables" },
  };
}
