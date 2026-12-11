import { hundredths, leaseLiabilityExact } from "./lease-liability-calc.ts";
import {
  type LeaseLiabilityContextResult,
  leaseLiabilityShown,
  type LeaseLiabilityFigures,
  money,
} from "./lease-liability-figures.ts";

// FAMA-32 (D1047): a lessee's lease liability and right-of-use asset (FA-14). A subpath export of
// its own (D814) holding the field rules and the pure calculation: the page calculates in the
// browser and the `leaseLiability` interpret scope recomputes on the server with the same code. The
// wire schema is lease-liability-schema.ts. There is no whole-set rule: well-formed fields are
// always `ok`.

export const leaseTimings = ["end", "start"] as const;
/** When each payment falls due: at the end or at the start of its period. There is no default. */
export type LeaseTiming = (typeof leaseTimings)[number];

export interface LeaseLiabilityInputs {
  /** The fixed payment of each period, 0.01–999,999,999.99. */
  readonly payment: string;
  /** A whole number of periods, 1–60. */
  readonly periods: string;
  /** The rate of one period in percent, 0.00–20.00; no conversion between years and months. */
  readonly ratePercent: string;
  /** `"end"` or `"start"`; anything else, the empty choice included, is a field problem. */
  readonly timing: string;
  readonly initialDirectCosts: string;
}
export const leaseLiabilityFields = [
  "payment",
  "periods",
  "ratePercent",
  "timing",
  "initialDirectCosts",
] as const;
export type LeaseLiabilityField = (typeof leaseLiabilityFields)[number];
type NumberField = Exclude<LeaseLiabilityField, "timing">;

const AMOUNT_MAX = 99_999_999_999n;
/** Each decimal field's bounds in hundredths; the periods' in whole periods. */
const bounds: Record<NumberField, { readonly min: bigint; readonly max: bigint }> = {
  payment: { min: 1n, max: AMOUNT_MAX },
  periods: { min: 1n, max: 60n },
  ratePercent: { min: 0n, max: 2_000n },
  initialDirectCosts: { min: 0n, max: AMOUNT_MAX },
};
/** Any sign, at most two places; the integer part is capped so the bound check stays exact. */
const DECIMAL = /^-?(?:0|[1-9]\d{0,11})(?:\.\d{1,2})?$/u;
const INTEGER = /^-?(?:0|[1-9]\d{0,11})$/u;

/** The bounds as text, for the page's "too small" and "too large" messages. */
export const leaseLiabilityLimits = (field: NumberField) =>
  field === "periods"
    ? { min: String(bounds.periods.min), max: String(bounds.periods.max) }
    : { min: money(bounds[field].min), max: money(bounds[field].max) };

export type LeaseLiabilityFieldCode =
  | "invalid_decimal"
  | "invalid_integer"
  | "invalid_timing"
  | "too_large"
  | "too_small";
export interface LeaseLiabilityIssue {
  readonly path: readonly [LeaseLiabilityField];
  readonly code: LeaseLiabilityFieldCode;
}

const isTiming = (value: unknown): value is LeaseTiming =>
  leaseTimings.some((timing) => timing === value);

/** The problem with one field's value, or undefined when it is well-formed and in range (D900). */
export function leaseLiabilityFieldIssue(
  field: LeaseLiabilityField,
  value: unknown,
): LeaseLiabilityFieldCode | undefined {
  if (field === "timing") return isTiming(value) ? undefined : "invalid_timing";
  const periods = field === "periods";
  if (typeof value !== "string" || !(periods ? INTEGER : DECIMAL).test(value))
    return periods ? "invalid_integer" : "invalid_decimal";
  const size = periods ? BigInt(value) : hundredths(value);
  if (size < bounds[field].min) return "too_small";
  return size > bounds[field].max ? "too_large" : undefined;
}

/** Every field's problem, in the order of the form. */
export function leaseLiabilityFieldIssues(inputs: LeaseLiabilityInputs): LeaseLiabilityIssue[] {
  return leaseLiabilityFields.flatMap((field): LeaseLiabilityIssue[] => {
    const code = leaseLiabilityFieldIssue(field, inputs[field]);
    return code ? [{ path: [field], code }] : [];
  });
}

export interface LeaseLiabilityInvalid {
  readonly status: "invalid";
  readonly issues: readonly LeaseLiabilityIssue[];
}
export type LeaseLiabilityResult = LeaseLiabilityFigures | LeaseLiabilityInvalid;

/** FA-14's figures, schedule and journal preview, or the field problems. */
export function calculateLeaseLiability(inputs: LeaseLiabilityInputs): LeaseLiabilityResult {
  const issues = leaseLiabilityFieldIssues(inputs);
  if (issues.length) return { status: "invalid", issues };
  return leaseLiabilityShown(leaseLiabilityExact(inputs));
}

/** How many payments are still unpaid at commencement, once periods and timing are valid. */
export function leaseUnpaidPeriods(
  inputs: Pick<LeaseLiabilityInputs, "periods" | "timing">,
): number | undefined {
  if (leaseLiabilityFieldIssue("periods", inputs.periods)) return undefined;
  if (leaseLiabilityFieldIssue("timing", inputs.timing)) return undefined;
  return Number(inputs.periods) - (inputs.timing === "start" ? 1 : 0);
}

export type LeaseInterestTrend = "singleRow" | "falls" | "notFalling";
export interface LeaseLiabilityAnswerClaims {
  readonly interestTrend: LeaseInterestTrend;
}

/**
 * AUDIT-06 (D1154, FA14-3): whether the ✦ answer may say interest falls. It compares only the
 * `interest` the excerpt already carries on its first and last rows, in cents; nothing is recomputed.
 * - `scheduleRows` 1 → `singleRow`: ✦ "只有 1 期" / "There is one period", no fall;
 * - last row's interest below the first's → `falls`: ✦ "利息随之总体下降" / "interest broadly falls";
 * - otherwise → `notFalling`: ✦ quotes the first and last interest without a trend.
 * The Copilot instruction states no trend, so it reads none of these.
 * Only called when some payment is unpaid (`scheduleRows` ≥ 1).
 */
export function leaseLiabilityAnswerClaims(
  result: Pick<LeaseLiabilityContextResult, "scheduleRows" | "scheduleExcerpt">,
): LeaseLiabilityAnswerClaims {
  const first = result.scheduleExcerpt[0];
  const last = result.scheduleExcerpt.at(-1);
  if (result.scheduleRows <= 1 || !first || !last) return { interestTrend: "singleRow" };
  const falls = hundredths(last.interest) < hundredths(first.interest);
  return { interestTrend: falls ? "falls" : "notFalling" };
}

export {
  amortisationSchedule,
  commencement,
  hundredths,
  leaseLiabilityExact,
  presentValues,
} from "./lease-liability-calc.ts";
export type { CentsFraction, ExactLeaseLiability, ExactLeaseRow } from "./lease-liability-calc.ts";
export {
  leaseLiabilityAccounts,
  leaseLiabilityContextResult,
  leaseLiabilitySteps,
  money,
} from "./lease-liability-figures.ts";
export type {
  LeaseLiabilityAccount,
  LeaseLiabilityContextResult,
  LeaseLiabilityEntry,
  LeaseLiabilityFigures,
  LeaseLiabilityLine,
  LeaseLiabilityStep,
  LeaseScheduleRow,
} from "./lease-liability-figures.ts";
