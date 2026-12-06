import type { BadDebtAllowanceInputs } from "./bad-debt-allowance.ts";
import {
  ZERO,
  compare,
  decimal,
  div,
  isZero,
  money,
  mul,
  sub,
  sum,
  type Ratio,
} from "./process-costing-ratio.ts";

// FAMA-18 (D944 ④–⑥): the exact layer of FA-7 and the one rounding step of each shown figure. The
// allowance is the sum of the exact losses, so it may differ from the sum of the shown losses.

const HUNDRED: Ratio = { n: 100n, d: 1n };

/** A well-formed decimal string that may carry a minus sign, exactly. */
const signed = (value: string): Ratio =>
  value.startsWith("-") ? sub(ZERO, decimal(value.slice(1))) : decimal(value);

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
  const losses = inputs.buckets.map((bucket, index) =>
    div(mul(balances[index] ?? ZERO, decimal(bucket.rate)), HUNDRED),
  );
  const totalReceivables = sum(...balances);
  const requiredAllowance = sum(...losses);
  const existingAllowance = signed(inputs.existingAllowance);
  return {
    losses,
    totalReceivables,
    requiredAllowance,
    existingAllowance,
    adjustment: sub(requiredAllowance, existingAllowance),
    netReceivables: sub(totalReceivables, requiredAllowance),
    allowanceRatio: isZero(totalReceivables)
      ? undefined
      : mul(div(requiredAllowance, totalReceivables), HUNDRED),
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
  const sign = compare(adjustment, ZERO);
  if (sign === 0) return { direction: "none", amount: money(ZERO) };
  if (sign > 0) return { direction: "provision", amount: money(adjustment) };
  return { direction: "reversal", amount: money(sub(ZERO, adjustment)) };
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
