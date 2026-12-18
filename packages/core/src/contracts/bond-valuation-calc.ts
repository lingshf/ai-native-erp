import { type BondValuationClaims, bondValuationClaims } from "./bond-valuation-claims.ts";
import type { BondValuationUnits } from "./bond-valuation-fields.ts";
import { fixed, roundedUnits } from "./exact-decimal.ts";

// FAMA-71 (D1285 ③): MA-30's bond value with yearly coupons and the principal repaid at
// maturity. Amounts are whole cents, rates basis points (R = 10,000), all BigInt. V is one exact
// fraction rounded once, half a cent away from zero (roundedUnits): the coupon is not rounded
// before discounting. PVM is rounded on its own and PVI = V − PVM, so the three rows always add
// up and equal rates give V = M exactly.

/** Every shown row in cents, in the result table's order (P is the input). */
export interface BondValuationCents {
  /** I = M × c. */
  readonly annualInterest: bigint;
  /** PVI = V − PVM. */
  readonly interestPresentValue: bigint;
  /** PVM = M / (1 + r)^n. */
  readonly principalPresentValue: bigint;
  /** V: the coupons' and the principal's present values together. */
  readonly bondValue: bigint;
  /** D = V − P, signed. */
  readonly valueLessPrice: bigint;
}

/** Every shown figure as a decimal string, and the claims. */
export type BondValuationFigures = { readonly status: "calculated" } & Readonly<
  Record<keyof BondValuationCents, string>
> & { readonly claims: BondValuationClaims };

const R = 10_000n;

/** V as one exact fraction over R × (R + r)^n, rounded once. */
function exactBondValue({ faceValue, couponRate, discountRate, years }: BondValuationUnits) {
  const growth = R + discountRate;
  let coupons = 0n;
  for (let t = 1n; t <= years; t += 1n) coupons += R ** t * growth ** (years - t);
  const numerator = faceValue * couponRate * coupons + faceValue * R * R ** years;
  return roundedUnits(numerator, R * growth ** years);
}

/** Every row of one valid input. */
export function bondValuationCents(units: BondValuationUnits): BondValuationCents {
  const bondValue = exactBondValue(units);
  const principalPresentValue = roundedUnits(
    units.faceValue * R ** units.years,
    (R + units.discountRate) ** units.years,
  );
  return {
    annualInterest: roundedUnits(units.faceValue * units.couponRate, R),
    interestPresentValue: bondValue - principalPresentValue,
    principalPresentValue,
    bondValue,
    valueLessPrice: bondValue - units.price,
  };
}

const yuan = (cents: bigint) => fixed(cents, 2);

/** MA-30's figures and claims from a valid input. */
export function bondValuationFigures(units: BondValuationUnits): BondValuationFigures {
  const cents = bondValuationCents(units);
  return {
    status: "calculated",
    annualInterest: yuan(cents.annualInterest),
    interestPresentValue: yuan(cents.interestPresentValue),
    principalPresentValue: yuan(cents.principalPresentValue),
    bondValue: yuan(cents.bondValue),
    valueLessPrice: yuan(cents.valueLessPrice),
    claims: bondValuationClaims({
      bondValue: cents.bondValue,
      faceValue: units.faceValue,
      price: units.price,
    }),
  };
}
