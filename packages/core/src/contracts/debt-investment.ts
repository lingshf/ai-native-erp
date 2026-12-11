import { debtInvestmentExact } from "./debt-investment-calc.ts";
import {
  type DebtInvestmentFigures,
  type DebtInvestmentRefusal,
  debtInvestmentRefused,
  debtInvestmentShown,
  money,
} from "./debt-investment-figures.ts";
import { hundredths } from "./effective-interest.ts";

// FAMA-33 (D1055): a debt investment measured at amortised cost (FA-15, FIN-1). A subpath export of
// its own (D814) holding the field rules and the pure calculation: the page calculates in the
// browser and the `debtInvestment` interpret scope recomputes on the server with the same code. The
// wire schema is debt-investment-schema.ts; the effective interest method is effective-interest.ts.

export interface DebtInvestmentInputs {
  /** 0.01–999,999,999.99. */
  readonly faceValue: string;
  /** The coupon rate of one period in percent, 0.00–20.00; no conversion between years and months. */
  readonly couponRatePercent: string;
  /** A whole number of periods, 1–60. */
  readonly periods: string;
  /** 0.01–999,999,999.99. */
  readonly price: string;
  /** 0–999,999,999.99. */
  readonly transactionCosts: string;
}
export const debtInvestmentFields = [
  "faceValue",
  "couponRatePercent",
  "periods",
  "price",
  "transactionCosts",
] as const;
export type DebtInvestmentField = (typeof debtInvestmentFields)[number];

const AMOUNT_MAX = 99_999_999_999n;
/** Each decimal field's bounds in hundredths; the periods' in whole periods. */
const bounds: Record<DebtInvestmentField, { readonly min: bigint; readonly max: bigint }> = {
  faceValue: { min: 1n, max: AMOUNT_MAX },
  couponRatePercent: { min: 0n, max: 2_000n },
  periods: { min: 1n, max: 60n },
  price: { min: 1n, max: AMOUNT_MAX },
  transactionCosts: { min: 0n, max: AMOUNT_MAX },
};
/** Any sign, at most two places; the integer part is capped so the bound check stays exact. */
const DECIMAL = /^-?(?:0|[1-9]\d{0,11})(?:\.\d{1,2})?$/u;
const INTEGER = /^-?(?:0|[1-9]\d{0,11})$/u;

/** The bounds as text, for the page's "too small" and "too large" messages. */
export const debtInvestmentLimits = (field: DebtInvestmentField) =>
  field === "periods"
    ? { min: String(bounds.periods.min), max: String(bounds.periods.max) }
    : { min: money(bounds[field].min), max: money(bounds[field].max) };

export type DebtInvestmentFieldCode =
  | "invalid_decimal"
  | "invalid_integer"
  | "too_large"
  | "too_small";
export interface DebtInvestmentIssue {
  readonly path: readonly [DebtInvestmentField];
  readonly code: DebtInvestmentFieldCode;
}

/** The problem with one field's value, or undefined when it is well-formed and in range (D900). */
export function debtInvestmentFieldIssue(
  field: DebtInvestmentField,
  value: unknown,
): DebtInvestmentFieldCode | undefined {
  const periods = field === "periods";
  if (typeof value !== "string" || !(periods ? INTEGER : DECIMAL).test(value))
    return periods ? "invalid_integer" : "invalid_decimal";
  const size = periods ? BigInt(value) : hundredths(value);
  if (size < bounds[field].min) return "too_small";
  return size > bounds[field].max ? "too_large" : undefined;
}

/** Every field's problem, in the order of the form. */
export function debtInvestmentFieldIssues(inputs: DebtInvestmentInputs): DebtInvestmentIssue[] {
  return debtInvestmentFields.flatMap((field): DebtInvestmentIssue[] => {
    const code = debtInvestmentFieldIssue(field, inputs[field]);
    return code ? [{ path: [field], code }] : [];
  });
}

/** Some field is malformed or out of range; nothing is calculated. */
export interface DebtInvestmentFieldProblems {
  readonly status: "fieldIssues";
  readonly issues: readonly DebtInvestmentIssue[];
}
export type DebtInvestmentResult =
  | DebtInvestmentFigures
  | DebtInvestmentRefusal
  | DebtInvestmentFieldProblems;

/** FA-15's figures, schedule and journal preview; why no effective rate exists; or field problems. */
export function calculateDebtInvestment(inputs: DebtInvestmentInputs): DebtInvestmentResult {
  const issues = debtInvestmentFieldIssues(inputs);
  if (issues.length) return { status: "fieldIssues", issues };
  const exact = debtInvestmentExact(inputs);
  return exact.status === "ok" ? debtInvestmentShown(exact) : debtInvestmentRefused(exact);
}

/** The initial amount, price plus transaction costs, once both are valid; shown beside the inputs. */
export function debtInvestmentInitialAmount(
  inputs: Pick<DebtInvestmentInputs, "price" | "transactionCosts">,
): string | undefined {
  if (debtInvestmentFieldIssue("price", inputs.price)) return undefined;
  if (debtInvestmentFieldIssue("transactionCosts", inputs.transactionCosts)) return undefined;
  return money(hundredths(inputs.price) + hundredths(inputs.transactionCosts));
}

export type DebtCouponClaim = "paid" | "zeroRate" | "roundsToZero";
export interface DebtInvestmentAnswerClaims {
  readonly coupon: DebtCouponClaim;
}

/**
 * AUDIT-06 (D1154, FA15-3): why the ✦ answer may or may not mention a coupon entry. Exact cents only.
 * - `couponCash` above 0.00 → `paid`: ✦ adds no clause;
 * - `couponRatePercent` exactly 0 → `zeroRate`: ✦ "零息债券……" / "With no coupon, …";
 * - otherwise (a rate above 0 whose coupon rounds to 0.00) → `roundsToZero`: ✦ "票面利率 C % 不为
 *   0，但每期票面利息舍入到分为 0.00" / "The coupon rate C % is not 0, but each coupon rounds to 0.00".
 * The Copilot instruction states no coupon case, so it reads none of these.
 */
export function debtInvestmentAnswerClaims(
  inputs: Pick<DebtInvestmentInputs, "couponRatePercent">,
  result: Pick<DebtInvestmentFigures, "couponCash">,
): DebtInvestmentAnswerClaims {
  if (hundredths(result.couponCash) > 0n) return { coupon: "paid" };
  return { coupon: hundredths(inputs.couponRatePercent) === 0n ? "zeroRate" : "roundsToZero" };
}

export { debtInvestmentExact, debtSchedule } from "./debt-investment-calc.ts";
export type {
  ExactDebtInvestment,
  ExactDebtRefusal,
  ExactDebtRow,
} from "./debt-investment-calc.ts";
export {
  debtInvestmentAccounts,
  debtInvestmentContextResult,
  debtInvestmentSteps,
  money,
  ratePercent,
} from "./debt-investment-figures.ts";
export type {
  DebtInvestmentAccount,
  DebtInvestmentContextResult,
  DebtInvestmentEntry,
  DebtInvestmentExcerpt,
  DebtInvestmentFigures,
  DebtInvestmentLine,
  DebtInvestmentRefusal,
  DebtInvestmentStep,
  DebtScheduleRow,
} from "./debt-investment-figures.ts";
export {
  atLeast,
  type CashFlows,
  type CentsFraction,
  effectiveRate,
  hundredths,
  presentValue,
  RATE_SCALE,
} from "./effective-interest.ts";
