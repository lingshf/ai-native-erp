import { fixed, roundedUnits } from "./exact-decimal.ts";
import { type LeaseOrBuyClaims, leaseOrBuyClaims } from "./lease-or-buy-claims.ts";
import type { LeaseOrBuyUnits } from "./lease-or-buy-fields.ts";

// FAMA-77 (D1311 ④): MA-34's exact layer, the lessee's lease-or-buy comparison. Amounts are whole
// cents, rates basis points (R = 10,000), all BigInt. The two factors are rounded to four places
// first, as the textbook's tables are, and the present values multiply the rounded factors. D, S,
// PVS, BV, TG, PVR, LA and PVL are each rounded once, half a cent away from zero (roundedUnits);
// every other row is a sum or difference of rounded rows, so the tables add up to the cent.

export type LeaseOrBuyRuleCode = "lease_exceeds_tax_life";
/** The whole-set rule is broken: its issue, without a field. */
export interface LeaseOrBuyInvalid {
  readonly status: "invalid";
  readonly issues: readonly { readonly path: readonly []; readonly code: LeaseOrBuyRuleCode }[];
}

/** Every calculated row in its units, in the result tables' order. */
export interface LeaseOrBuyUnitsOut {
  /** r = rd × (1 − t), in basis points, rounded only for display. */
  readonly afterTaxBorrowingRate: bigint;
  /** AF at r for n years, in ten-thousandths. */
  readonly annuityFactor: bigint;
  /** DF at rp for n years, in ten-thousandths. */
  readonly discountFactor: bigint;
  /** D = P ÷ T. */
  readonly annualDepreciation: bigint;
  /** S = D × t. */
  readonly depreciationTaxShield: bigint;
  /** PVS = S × AF. */
  readonly pvTaxShields: bigint;
  /** BV = P × (T − n) ÷ T. */
  readonly bookValueAtEnd: bigint;
  /** G = R − BV, signed. */
  readonly disposalGain: bigint;
  /** TG = G × t, signed. */
  readonly gainTax: bigint;
  /** RC = R − TG. */
  readonly afterTaxResidual: bigint;
  /** PVR = RC × DF. */
  readonly pvResidual: bigint;
  /** PC = P − PVS − PVR. */
  readonly netCostOfBuying: bigint;
  /** LA = L × (1 − t). */
  readonly afterTaxRent: bigint;
  /** PVL = LA × AF. */
  readonly pvAfterTaxRent: bigint;
  /** NAL = PC − PVL, signed. */
  readonly netAdvantageOfLeasing: bigint;
}

/** The three rates as two- and four-place strings, every amount to two places, and the claims. */
export type LeaseOrBuyFigures = { readonly status: "calculated" } & Readonly<
  Record<keyof LeaseOrBuyUnitsOut, string>
> & { readonly claims: LeaseOrBuyClaims };

const R = 10_000n;
const FACTOR_ROWS = new Set<keyof LeaseOrBuyUnitsOut>(["annuityFactor", "discountFactor"]);

/** A lease term longer than the tax depreciation life is outside this page. */
export function leaseOrBuyRuleCodes(units: LeaseOrBuyUnits): LeaseOrBuyRuleCode[] {
  return units.leaseTerm > units.taxLife ? ["lease_exceeds_tax_life"] : [];
}

/**
 * [1 − (1 + r)^−n] ÷ r to four places, with r = rate ÷ scale; n when r is 0. Multiplied out,
 * it is scale × [(scale + rate)^n − scale^n] ÷ [rate × (scale + rate)^n].
 */
export function annuityFactor(rate: bigint, scale: bigint, years: bigint): bigint {
  if (rate === 0n) return years * R;
  const grown = (scale + rate) ** years;
  return roundedUnits(R * scale * (grown - scale ** years), rate * grown);
}

/** (1 + rate ÷ R)^−n to four places. */
export const discountFactor = (rate: bigint, years: bigint) =>
  roundedUnits(R * R ** years, (R + rate) ** years);

/** `amount` times `basisPoints` ÷ R, rounded once. */
const share = (amount: bigint, basisPoints: bigint) => roundedUnits(amount * basisPoints, R);

/** The buying side, after the depreciation: tax shields, the residual and the net cost. */
function buying(units: LeaseOrBuyUnits, annuity: bigint, discount: bigint) {
  const { purchaseCost: P, taxLife: T, leaseTerm: n, residualProceeds, taxRate } = units;
  const annualDepreciation = roundedUnits(P, T);
  const depreciationTaxShield = share(annualDepreciation, taxRate);
  const pvTaxShields = share(depreciationTaxShield, annuity);
  const bookValueAtEnd = roundedUnits(P * (T - n), T);
  const disposalGain = residualProceeds - bookValueAtEnd;
  const gainTax = share(disposalGain, taxRate);
  const afterTaxResidual = residualProceeds - gainTax;
  const pvResidual = share(afterTaxResidual, discount);
  return {
    annualDepreciation,
    depreciationTaxShield,
    pvTaxShields,
    bookValueAtEnd,
    disposalGain,
    gainTax,
    afterTaxResidual,
    pvResidual,
    netCostOfBuying: P - pvTaxShields - pvResidual,
  };
}

/** Every row of one valid input that meets the whole-set rule. */
export function leaseOrBuyRows(units: LeaseOrBuyUnits): LeaseOrBuyUnitsOut {
  const rateNumerator = units.borrowingRate * (R - units.taxRate);
  const annuity = annuityFactor(rateNumerator, R * R, units.leaseTerm);
  const discount = discountFactor(units.residualRate, units.leaseTerm);
  const buy = buying(units, annuity, discount);
  const afterTaxRent = share(units.annualRent, R - units.taxRate);
  const pvAfterTaxRent = share(afterTaxRent, annuity);
  return {
    afterTaxBorrowingRate: roundedUnits(rateNumerator, R),
    annuityFactor: annuity,
    discountFactor: discount,
    ...buy,
    afterTaxRent,
    pvAfterTaxRent,
    netAdvantageOfLeasing: buy.netCostOfBuying - pvAfterTaxRent,
  };
}

/** MA-34's figures and claims from a valid input that meets the whole-set rule. */
export function leaseOrBuyFigures(units: LeaseOrBuyUnits): LeaseOrBuyFigures {
  const rows = leaseOrBuyRows(units);
  const texts = Object.fromEntries(
    Object.entries(rows).map(([key, value]) => [
      key,
      fixed(value, FACTOR_ROWS.has(key as keyof LeaseOrBuyUnitsOut) ? 4 : 2),
    ]),
  ) as Record<keyof LeaseOrBuyUnitsOut, string>;
  return { status: "calculated", ...texts, claims: leaseOrBuyClaims(rows) };
}
