import { fixed, roundedUnits } from "./exact-decimal.ts";
import {
  type ShortTermFinancingClaims,
  shortTermFinancingClaims,
} from "./short-term-financing-claims.ts";
import type { ShortTermFinancingUnits } from "./short-term-financing-fields.ts";

// FAMA-81 (D1319 ④): MA-37's exact layer. Percentages are whole hundredths of a percent (10^-4)
// and days whole, all BigInt. Every figure is an exact quotient, rounded once, only when shown,
// half away from zero (roundedUnits), to two places of a percent; a year is 360 days.

export type ShortTermFinancingRuleCode = "credit_not_after_discount";
/** The whole-set rule is broken: its issue, without a field. */
export interface ShortTermFinancingInvalid {
  readonly status: "invalid";
  readonly issues: readonly {
    readonly path: readonly [];
    readonly code: ShortTermFinancingRuleCode;
  }[];
}

/** The result table's rows in order, as percentages to two places without "%". */
export const shortTermFinancingRows = ["forgoCost", "usableShare", "effectiveLoanRate"] as const;
export type ShortTermFinancingRow = (typeof shortTermFinancingRows)[number];

/** Every shown figure as a decimal string, and the claim. */
export type ShortTermFinancingFigures = { readonly status: "calculated" } & Readonly<
  Record<ShortTermFinancingRow, string>
> & { readonly claims: ShortTermFinancingClaims };

const ONE = 10_000n;
const DAYS_IN_YEAR = 360n;

/** A credit period not after the discount period gains no days by forgoing: no formula. */
export function shortTermFinancingRuleCodes(
  units: ShortTermFinancingUnits,
): ShortTermFinancingRuleCode[] {
  return units.creditDays <= units.discountDays ? ["credit_not_after_discount"] : [];
}

/** A quotient of hundredths of a percent, rounded once and shown to two places. */
const percent = (numerator: bigint, denominator: bigint) =>
  fixed(roundedUnits(numerator, denominator), 2);

/** MA-37's shown figures and claim from a valid input that keeps the whole-set rule. */
export function shortTermFinancingFigures(
  units: ShortTermFinancingUnits,
): ShortTermFinancingFigures {
  const { discountRate: d, loanRate: r, compensatingBalance: k } = units;
  const extraDays = units.creditDays - units.discountDays;
  return {
    status: "calculated",
    forgoCost: percent(d * DAYS_IN_YEAR * ONE, (ONE - d) * extraDays),
    usableShare: fixed(ONE - k, 2),
    effectiveLoanRate: percent(r * ONE, ONE - k),
    claims: shortTermFinancingClaims(units),
  };
}
