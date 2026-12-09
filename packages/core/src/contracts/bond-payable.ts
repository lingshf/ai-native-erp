import { bondPayableExact } from "./bond-payable-calc.ts";
import {
  type BondPayableFigures,
  type BondPayableRefusal,
  bondPayableRefused,
  bondPayableShown,
} from "./bond-payable-figures.ts";
import {
  type DebtInvestmentField,
  type DebtInvestmentFieldCode,
  debtInvestmentFieldIssue,
  debtInvestmentLimits,
} from "./debt-investment.ts";
import { hundredths } from "./effective-interest.ts";

// FAMA-37 (D1077): a convertible bond from the issuer's side (FA-19, FIN-5). A subpath export of
// its own (D814) holding the field rules and the pure calculation: the page calculates in the
// browser and the `bondPayable` interpret scope recomputes on the server with the same code. FIN-1's
// field rules and effective interest functions are called, never copied. The wire schema is
// bond-payable-schema.ts, the exact layer -calc.ts and the shown layer -figures.ts.

export interface BondPayableInputs {
  /** 0.01–999,999,999.99. */
  readonly faceValue: string;
  /** The coupon rate of one period in percent, 0.00–20.00. */
  readonly couponRatePercent: string;
  /** A whole number of periods, 1–60. */
  readonly periods: string;
  /** A similar bond's rate without the conversion right, one period in percent, 0.01–20.00. */
  readonly marketRatePercent: string;
  /** 0.01–999,999,999.99. */
  readonly proceeds: string;
  /** The period at whose end the whole issue converts, after its coupon: 1..periods. */
  readonly conversionPeriod: string;
  /** The par value of the shares issued on conversion, 0.01–999,999,999.99. */
  readonly shareCapital: string;
}
export const bondPayableFields = [
  "faceValue",
  "couponRatePercent",
  "periods",
  "marketRatePercent",
  "proceeds",
  "conversionPeriod",
  "shareCapital",
] as const;
export type BondPayableField = (typeof bondPayableFields)[number];

/** The FIN-1 field whose rule each input takes; the market rate and conversion period then narrow it. */
const finOneRule: Record<BondPayableField, DebtInvestmentField> = {
  faceValue: "faceValue",
  couponRatePercent: "couponRatePercent",
  periods: "periods",
  marketRatePercent: "couponRatePercent",
  proceeds: "price",
  conversionPeriod: "periods",
  shareCapital: "price",
};
const MAX_PERIODS = "60";

/** The latest conversion period: the number of periods, or 60 while that is not valid. */
export function conversionLimit(periods: string): string {
  return debtInvestmentFieldIssue("periods", periods) ? MAX_PERIODS : periods;
}

/** The bounds as text, for the page's "too small" and "too large" messages. */
export function bondPayableLimits(field: BondPayableField, periods: string) {
  const limits = debtInvestmentLimits(finOneRule[field]);
  if (field === "marketRatePercent") return { ...limits, min: "0.01" };
  return field === "conversionPeriod" ? { ...limits, max: conversionLimit(periods) } : limits;
}

export type BondPayableFieldCode = DebtInvestmentFieldCode;
export interface BondPayableIssue {
  readonly path: readonly [BondPayableField];
  readonly code: BondPayableFieldCode;
}

/** One field's problem by FIN-1's rule; a zero market rate is too small (D1077 ②). */
function fieldIssue(field: BondPayableField, value: unknown): BondPayableFieldCode | undefined {
  const code = debtInvestmentFieldIssue(finOneRule[field], value);
  if (code || field !== "marketRatePercent") return code;
  return hundredths(value as string) === 0n ? "too_small" : undefined;
}

/**
 * Every field's problem, in the order of the form. A well-formed conversion period after the
 * number of periods (or after 60 while that is not valid) is `too_large` (D1077 ②).
 */
export function bondPayableFieldIssues(inputs: BondPayableInputs): BondPayableIssue[] {
  return bondPayableFields.flatMap((field): BondPayableIssue[] => {
    const code = fieldIssue(field, inputs[field]);
    if (code) return [{ path: [field], code }];
    const late =
      field === "conversionPeriod" &&
      Number(inputs.conversionPeriod) > Number(conversionLimit(inputs.periods));
    return late ? [{ path: [field], code: "too_large" }] : [];
  });
}

/** Some field is malformed or out of range; nothing is calculated. */
export interface BondPayableFieldProblems {
  readonly status: "fieldIssues";
  readonly issues: readonly BondPayableIssue[];
}
export type BondPayableResult = BondPayableFigures | BondPayableRefusal | BondPayableFieldProblems;

/** FA-19's split, schedule, conversion and journal preview; why the set is refused; or field problems. */
export function calculateBondPayable(inputs: BondPayableInputs): BondPayableResult {
  const issues = bondPayableFieldIssues(inputs);
  if (issues.length) return { status: "fieldIssues", issues };
  const exact = bondPayableExact(inputs);
  return exact.status === "ok" ? bondPayableShown(exact) : bondPayableRefused(exact);
}

export {
  type BondPayableRefusalReason,
  bondPayableExact,
  bondPayableValues,
  type ExactBondPayable,
  type ExactBondRefusal,
  liabilityAtIssue,
} from "./bond-payable-calc.ts";
export {
  bondPayableAccounts,
  bondPayableContextResult,
  bondPayableSteps,
} from "./bond-payable-figures.ts";
export type {
  BondPayableAccount,
  BondPayableContextResult,
  BondPayableEntry,
  BondPayableExcerpt,
  BondPayableFigures,
  BondPayableLine,
  BondPayableRefusal,
  BondPayableRow,
  BondPayableStep,
} from "./bond-payable-figures.ts";
