import { fixed, roundedUnits } from "./exact-decimal.ts";
import type { StockValuationUnits } from "./stock-valuation-fields.ts";
import { type StockValuationClaims, stockValuationClaims } from "./stock-valuation-claims.ts";

// FAMA-72 (D1290 ③④): MA-31's share value under zero or constant dividend growth. Amounts are
// whole cents, rates basis points (R = 10,000), all BigInt. V comes from the exact next-year
// dividend D0 × (R + g) / R and is rounded once, half a cent away from zero (roundedUnits); it is
// never recomputed from the rounded D1. Zero growth is the same formula with g = 0 (V = D0 / rs).

export type StockValuationRuleCode = "growth_not_below_return";
/** The whole-set rule is broken: its issue, without a field. */
export interface StockValuationInvalid {
  readonly status: "invalid";
  readonly issues: readonly {
    readonly path: readonly [];
    readonly code: StockValuationRuleCode;
  }[];
}

/** Every shown row in cents, in the result table's order (P is the input). */
export interface StockValuationCents {
  /** D1 = D0 × (1 + g). */
  readonly nextDividend: bigint;
  /** V = D0 × (1 + g) / (rs − g). */
  readonly shareValue: bigint;
  /** D = V − P, signed. */
  readonly valueLessPrice: bigint;
}

/** Every shown figure as a decimal string, and the claims. */
export type StockValuationFigures = { readonly status: "calculated" } & Readonly<
  Record<keyof StockValuationCents, string>
> & { readonly claims: StockValuationClaims };

/** The constant-growth model applies only when the required return is above the growth rate. */
export function stockValuationRuleCodes(units: StockValuationUnits): StockValuationRuleCode[] {
  return units.requiredReturn <= units.growthRate ? ["growth_not_below_return"] : [];
}

const R = 10_000n;

/** Every row of one valid input that meets the whole-set rule. */
export function stockValuationCents(units: StockValuationUnits): StockValuationCents {
  const exactNextDividend = units.dividend * (R + units.growthRate);
  const shareValue = roundedUnits(exactNextDividend, units.requiredReturn - units.growthRate);
  return {
    nextDividend: roundedUnits(exactNextDividend, R),
    shareValue,
    valueLessPrice: shareValue - units.price,
  };
}

const yuan = (cents: bigint) => fixed(cents, 2);

/** MA-31's figures and claims from a valid input that meets the whole-set rule. */
export function stockValuationFigures(units: StockValuationUnits): StockValuationFigures {
  const cents = stockValuationCents(units);
  return {
    status: "calculated",
    nextDividend: yuan(cents.nextDividend),
    shareValue: yuan(cents.shareValue),
    valueLessPrice: yuan(cents.valueLessPrice),
    claims: stockValuationClaims({
      growthRate: units.growthRate,
      shareValue: cents.shareValue,
      price: units.price,
    }),
  };
}
