import { discounted, type ExactRate, npvNumerator } from "./capital-budgeting-exact.ts";
import { type ConvertibleBondUnits, PERCENT_UNITS } from "./convertible-bond-fields.ts";

// FAMA-85 (D1327 ⑤, S63 rules 23, 27 and 31): the one place MA-39's claims are decided. The
// calculation (convertible-bond-calc.ts) calls it once and puts the answer in `result.claims`;
// the page, the demo answer and the Copilot instruction only read it. `conversion` compares the
// call-year conversion value rounded to cents with the call price, as the cash flow uses it.
// `range` reads the sign of the exact net present value at the straight-bond rate and at the
// pre-tax cost of equity, never the shown rates: h′ shows 12.00% yet is within the range.

/** The claims' values. */
export const convertibleBondClaimValues = {
  conversion: ["convert", "redeem"],
  range: ["within", "tooLow", "tooHigh"],
} as const;
export type ConvertibleBondConversion = (typeof convertibleBondClaimValues)["conversion"][number];
export type ConvertibleBondRange = (typeof convertibleBondClaimValues)["range"][number];

/** What may be said about one result: convert or take the call price; where the cost falls. */
export interface ConvertibleBondClaims {
  readonly conversion: ConvertibleBondConversion;
  readonly range: ConvertibleBondRange;
}

/** The investor's side of the call year, in cents, as the calculation settles it. */
export interface ConvertibleBondInvestorFlows {
  /** The conversion value at the call year, rounded once to cents. */
  readonly conversionAtCall: bigint;
  /** The coupons of years 1 to k, the last with what the investor receives added. */
  readonly flows: readonly bigint[];
}

/** The investor converts only when the rounded conversion value is above the call price. */
export const convertibleBondConverts = (units: ConvertibleBondUnits, conversionAtCall: bigint) =>
  conversionAtCall > units.callPrice;

/** The straight-bond rate rd and the pre-tax cost of equity ke ÷ (1 − T) as exact fractions. */
export const straightBondRate = (units: ConvertibleBondUnits): ExactRate => ({
  numerator: units.straightRate,
  denominator: PERCENT_UNITS,
});
export const preTaxEquityRate = (units: ConvertibleBondUnits): ExactRate => ({
  numerator: units.equityCost,
  denominator: PERCENT_UNITS - units.taxRate,
});

const npvAt = (units: ConvertibleBondUnits, flows: readonly bigint[], rate: ExactRate) =>
  npvNumerator(units.issuePrice, discounted(flows, rate));

/**
 * S63 rule 27: MA-39's only claim gate, for input that keeps the four whole-set rules. The flows
 * change sign once, so the net present value falls as the rate rises: NPV(rd) ≤ 0 means the cost
 * is at most rd (tooLow); else NPV(kp) ≥ 0 means it is at least kp (tooHigh); else within. The
 * second rule keeps rd below kp, so the three are exclusive.
 */
export function convertibleBondClaims(
  units: ConvertibleBondUnits,
  investor: ConvertibleBondInvestorFlows,
): ConvertibleBondClaims {
  const conversion = convertibleBondConverts(units, investor.conversionAtCall)
    ? "convert"
    : "redeem";
  if (npvAt(units, investor.flows, straightBondRate(units)) <= 0n)
    return { conversion, range: "tooLow" };
  if (npvAt(units, investor.flows, preTaxEquityRate(units)) >= 0n)
    return { conversion, range: "tooHigh" };
  return { conversion, range: "within" };
}
