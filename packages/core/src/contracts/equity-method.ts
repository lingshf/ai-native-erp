import { acquisitionMeasurement, equityMethodExact, hundredths } from "./equity-method-calc.ts";
import { equityMethodShown, money, type EquityMethodFigures } from "./equity-method-figures.ts";
import type { GoodwillEffect } from "./equity-method-calc.ts";

// FAMA-30 (D1042): long-term equity investment under the equity method (FA-12). A subpath export
// of its own (D814) holding the field rule, the whole-set rule and the pure calculation: the page
// calculates in the browser and the `equityMethod` interpret scope recomputes on the server with
// the same code. The wire schema is equity-method-schema.ts.

export interface EquityMethodInputs {
  /** The price paid, 0.01–999,999,999.99. */
  readonly cost: string;
  /** The investee's identifiable net assets at fair value on acquisition. */
  readonly investeeFairNetAssets: string;
  /** Percent, 20.00–50.00. */
  readonly ownershipPercent: string;
  /** Signed; a loss is negative. */
  readonly investeeNetIncome: string;
  /** Signed; a decrease is negative. */
  readonly investeeOci: string;
  readonly investeeDividends: string;
}
export const equityMethodFields = [
  "cost",
  "investeeFairNetAssets",
  "ownershipPercent",
  "investeeNetIncome",
  "investeeOci",
  "investeeDividends",
] as const;
export type EquityMethodField = (typeof equityMethodFields)[number];

/** Each field's bounds in hundredths. */
const AMOUNT_MAX = 99_999_999_999n;
const bounds: Record<EquityMethodField, { readonly min: bigint; readonly max: bigint }> = {
  cost: { min: 1n, max: AMOUNT_MAX },
  investeeFairNetAssets: { min: 0n, max: AMOUNT_MAX },
  ownershipPercent: { min: 2_000n, max: 5_000n },
  investeeNetIncome: { min: -AMOUNT_MAX, max: AMOUNT_MAX },
  investeeOci: { min: -AMOUNT_MAX, max: AMOUNT_MAX },
  investeeDividends: { min: 0n, max: AMOUNT_MAX },
};
/** Any sign, at most two places; the integer part is capped so the bound check stays exact. */
const DECIMAL = /^-?(?:0|[1-9]\d{0,11})(?:\.\d{1,2})?$/u;

/** The bounds as text, for the page's "too small" and "too large" messages. */
export const equityMethodLimits = (field: EquityMethodField) => ({
  min: money(bounds[field].min),
  max: money(bounds[field].max),
});

export type EquityMethodFieldCode = "invalid_decimal" | "too_large" | "too_small";
export type EquityMethodIssueCode = EquityMethodFieldCode | "negative_before_income";
/** `path` names the field; it is empty for the whole-set rule. */
export interface EquityMethodIssue {
  readonly path: readonly EquityMethodField[];
  readonly code: EquityMethodIssueCode;
}

/** The problem with one field's text, or undefined when it is well-formed and in range (D900). */
export function equityMethodFieldIssue(
  field: EquityMethodField,
  value: unknown,
): EquityMethodFieldCode | undefined {
  if (typeof value !== "string" || !DECIMAL.test(value)) return "invalid_decimal";
  const size = hundredths(value);
  if (size < bounds[field].min) return "too_small";
  return size > bounds[field].max ? "too_large" : undefined;
}

/** Every field's problem, in the order of the form. */
export function equityMethodFieldIssues(inputs: EquityMethodInputs): EquityMethodIssue[] {
  return equityMethodFields.flatMap((field): EquityMethodIssue[] => {
    const code = equityMethodFieldIssue(field, inputs[field]);
    return code ? [{ path: [field], code }] : [];
  });
}

export interface EquityMethodInvalid {
  readonly status: "invalid";
  readonly issues: readonly EquityMethodIssue[];
}
export type EquityMethodResult = EquityMethodFigures | EquityMethodInvalid;

/** The whole-set rule (D1042): OCI and dividends must not take the carrying amount below zero. */
const negativeBeforeIncome: EquityMethodInvalid = {
  status: "invalid",
  issues: [{ path: [], code: "negative_before_income" }],
};

/** FA-12's figures and journal preview, or the field problems, or the whole-set rule. */
export function calculateEquityMethod(inputs: EquityMethodInputs): EquityMethodResult {
  const issues = equityMethodFieldIssues(inputs);
  if (issues.length) return { status: "invalid", issues };
  const exact = equityMethodExact(inputs);
  return exact.carryingBeforeIncome < 0n ? negativeBeforeIncome : equityMethodShown(exact);
}

export interface EquityMethodAcquisition {
  readonly shareOfFairValue: string;
  readonly goodwillEffect: GoodwillEffect;
  readonly bargainGain: string;
  readonly implicitGoodwill: string;
  readonly initialCarrying: string;
}
/**
 * The initial measurement — the share of the fair value and how it compares with the cost — from the three acquisition fields
 * alone, so the page can show it beside them before the year's fields are valid; undefined while
 * any of the three is invalid.
 */
export function equityMethodAcquisition(
  inputs: Pick<EquityMethodInputs, "cost" | "investeeFairNetAssets" | "ownershipPercent">,
): EquityMethodAcquisition | undefined {
  const fields = ["cost", "investeeFairNetAssets", "ownershipPercent"] as const;
  if (fields.some((field) => equityMethodFieldIssue(field, inputs[field]))) return undefined;
  const measured = acquisitionMeasurement(inputs);
  return {
    shareOfFairValue: money(measured.shareOfFairValue),
    goodwillEffect: measured.goodwillEffect,
    bargainGain: money(measured.bargainGain),
    implicitGoodwill: money(measured.implicitGoodwill),
    initialCarrying: money(measured.initialCarrying),
  };
}

/**
 * AUDIT-03 (D1145): whether FA-12 may speak of a loss beyond a zero carrying amount, in cents.
 * The page, the ✦ answer and the scope's claims instruction all read it:
 * - `lossUnrecognized` (`unrecognizedLoss` is not 0) → `equityMethod.memorandum` and
 *   `equityMethod.excessLoss`, the ✦ `excessLossSentence`, and the instruction to quote it.
 * - `hasDividendShare` (AUDIT-11, D1160, FA12-3: the investor's `dividendShare` is not 0, so a
 *   declared dividend that rounds to 0.00 counts as none) → when false, the ✦ `carryingSentence`
 *   says no dividend reduces the carrying amount, and the instruction names no dividend entry.
 */
export interface EquityMethodClaims {
  readonly lossUnrecognized: boolean;
  readonly hasDividendShare: boolean;
}

export function equityMethodClaims(
  result: Pick<EquityMethodFigures, "unrecognizedLoss" | "dividendShare">,
): EquityMethodClaims {
  return {
    lossUnrecognized: hundredths(result.unrecognizedLoss) !== 0n,
    hasDividendShare: hundredths(result.dividendShare) !== 0n,
  };
}

export {
  acquisitionMeasurement,
  equityMethodExact,
  equityShares,
  hundredths,
} from "./equity-method-calc.ts";
export type {
  EquityInitialMeasurement,
  ExactEquityMethod,
  ExactEquityShares,
  GoodwillEffect,
} from "./equity-method-calc.ts";
export { equityMethodAccounts, equityMethodSteps, money } from "./equity-method-figures.ts";
export type {
  EquityMethodAccount,
  EquityMethodEntry,
  EquityMethodFigures,
  EquityMethodStep,
} from "./equity-method-figures.ts";
