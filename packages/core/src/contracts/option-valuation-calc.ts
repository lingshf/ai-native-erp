import { fixed, roundedUnits } from "./exact-decimal.ts";
import { type OptionValuationClaims, optionValuationClaims } from "./option-valuation-claims.ts";
import type { OptionValuationUnits } from "./option-valuation-fields.ts";

// FAMA-78 (D1312 ④): MA-35's exact layer, a one-period binomial tree for a European call, the put
// by put-call parity. Prices are whole cents, the moves and the rate basis points (R = 10,000), all
// BigInt. Every figure is an exact quotient of two BigInts and is rounded once, only when shown,
// half away from zero (roundedUnits): H and p to four places, the rest to two. So the shown rows
// need not add up to the cent, except TV, which is the rounded C less the exact IV.

export type OptionValuationRuleCode = "rate_not_below_up_move";
/** The whole-set rule is broken: its issue, without a field. */
export interface OptionValuationInvalid {
  readonly status: "invalid";
  readonly issues: readonly {
    readonly path: readonly [];
    readonly code: OptionValuationRuleCode;
  }[];
}

/** An exact value numerator ÷ denominator; the denominator is positive. */
export interface Quotient {
  readonly numerator: bigint;
  readonly denominator: bigint;
}

/** The exact figures: amounts in cents; the hedge ratio and probability as plain numbers. */
export interface OptionValuationExact {
  /** Su = S0 × (1 + u). */
  readonly upPrice: Quotient;
  /** Sd = S0 × (1 − d). */
  readonly downPrice: Quotient;
  /** Cu = max(Su − K, 0). */
  readonly upPayoff: Quotient;
  /** Cd = max(Sd − K, 0). */
  readonly downPayoff: Quotient;
  /** H = (Cu − Cd) ÷ (Su − Sd). */
  readonly hedgeRatio: Quotient;
  /** B = (H × Sd − Cd) ÷ (1 + r). */
  readonly borrowing: Quotient;
  /** C = H × S0 − B. */
  readonly callValue: Quotient;
  /** p = (r + d) ÷ (u + d). */
  readonly upProbability: Quotient;
  /** P = C − S0 + K ÷ (1 + r). */
  readonly putValue: Quotient;
}

/** The result tables' rows in order, as decimal strings. */
export const optionValuationRows = [
  "upPrice",
  "downPrice",
  "upPayoff",
  "downPayoff",
  "hedgeRatio",
  "borrowing",
  "callValue",
  "upProbability",
  "putValue",
  "intrinsicValue",
  "timeValue",
] as const;
export type OptionValuationRow = (typeof optionValuationRows)[number];

/** Every shown figure as a decimal string, and the claims. */
export type OptionValuationFigures = { readonly status: "calculated" } & Readonly<
  Record<OptionValuationRow, string>
> & { readonly claims: OptionValuationClaims };

const R = 10_000n;
const quotient = (numerator: bigint, denominator = 1n): Quotient => ({ numerator, denominator });
const atLeastZero = (value: bigint) => (value > 0n ? value : 0n);

/** A risk-free rate at or above the up move leaves room for arbitrage: outside this page. */
export function optionValuationRuleCodes(units: OptionValuationUnits): OptionValuationRuleCode[] {
  return units.riskFreeRate >= units.upMove ? ["rate_not_below_up_move"] : [];
}

/** The exact figures of one valid input that keeps the whole-set rule. */
export function optionValuationExact(units: OptionValuationUnits): OptionValuationExact {
  const { stockPrice: S, upMove: u, downMove: d, strikePrice: K, riskFreeRate: r } = units;
  // Prices over R: Su and Sd are whole in cents × R, and so are the payoffs.
  const up = S * (R + u);
  const down = S * (R - d);
  const upPayoff = atLeastZero(up - K * R);
  const downPayoff = atLeastZero(down - K * R);
  const spread = up - down;
  const hedge = upPayoff - downPayoff;
  // B, C and P share the denominator spread × (R + r), in cents.
  const shared = spread * (R + r);
  const borrowing = hedge * down - downPayoff * spread;
  const call = hedge * S * (R + r) - borrowing;
  return {
    upPrice: quotient(up, R),
    downPrice: quotient(down, R),
    upPayoff: quotient(upPayoff, R),
    downPayoff: quotient(downPayoff, R),
    hedgeRatio: quotient(hedge, spread),
    borrowing: quotient(borrowing, shared),
    callValue: quotient(call, shared),
    upProbability: quotient(r + d, u + d),
    putValue: quotient(call - S * shared + K * R * spread, shared),
  };
}

const cents = ({ numerator, denominator }: Quotient) => roundedUnits(numerator, denominator);
const amount = (value: Quotient) => fixed(cents(value), 2);
const fourPlaces = ({ numerator, denominator }: Quotient) =>
  fixed(roundedUnits(numerator * R, denominator), 4);

/** MA-35's shown figures and claims from a valid input that keeps the whole-set rule. */
export function optionValuationFigures(units: OptionValuationUnits): OptionValuationFigures {
  const exact = optionValuationExact(units);
  const intrinsicValue = atLeastZero(units.stockPrice - units.strikePrice);
  const timeValue = cents(exact.callValue) - intrinsicValue;
  const claims = optionValuationClaims({
    stockPrice: units.stockPrice,
    strikePrice: units.strikePrice,
    timeValue,
  });
  return {
    status: "calculated",
    upPrice: amount(exact.upPrice),
    downPrice: amount(exact.downPrice),
    upPayoff: amount(exact.upPayoff),
    downPayoff: amount(exact.downPayoff),
    hedgeRatio: fourPlaces(exact.hedgeRatio),
    borrowing: amount(exact.borrowing),
    callValue: amount(exact.callValue),
    upProbability: fourPlaces(exact.upProbability),
    putValue: amount(exact.putValue),
    intrinsicValue: fixed(intrinsicValue, 2),
    timeValue: fixed(timeValue, 2),
    claims,
  };
}
