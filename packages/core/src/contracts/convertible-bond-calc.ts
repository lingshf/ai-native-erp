import { internalRateOfReturn } from "./capital-budgeting-irr.ts";
import {
  type ConvertibleBondClaims,
  convertibleBondClaims,
  convertibleBondConverts,
} from "./convertible-bond-claims.ts";
import { type ConvertibleBondUnits, PERCENT_UNITS } from "./convertible-bond-fields.ts";
import { fixed, roundedUnits } from "./exact-decimal.ts";

// FAMA-85 (D1327 ④): MA-39's exact layer, from the investor's side. Amounts are BigInt cents,
// percentages whole hundredths of a percent. Each year-end value is an exact fraction, rounded
// once, only when shown, half away from zero (roundedUnits); the floor is the larger of the two
// exact values. The coupon is rounded to cents first because it is a cash flow, and the call-year
// conversion value is rounded to cents before it joins the flows. The rate of return is MA-6's
// (capital-budgeting-irr.ts), never a second solver.

/** The four whole-set rules, judged in this order; the first broken one blocks. */
export const convertibleBondRuleCodes = [
  "call_after_term",
  "range_empty",
  "irr_not_positive",
  "irr_out_of_range",
] as const;
export type ConvertibleBondRuleCode = (typeof convertibleBondRuleCodes)[number];
/** A whole-set rule is broken: its issue, without a field. */
export interface ConvertibleBondFinancingInvalid {
  readonly status: "invalid";
  readonly issues: readonly {
    readonly path: readonly [];
    readonly code: ConvertibleBondRuleCode;
  }[];
}

/** One year end of the value table, as two-place amounts. */
export interface ConvertibleBondYearRow {
  readonly year: number;
  readonly straightValue: string;
  readonly conversionValue: string;
  readonly floorValue: string;
}

/** The figures the context, the claims and the financing-cost table read, in that order. */
export const convertibleBondResultKeys = [
  "coupon",
  "straightValueAtCall",
  "conversionValueAtCall",
  "floorValueAtCall",
  "investorReceives",
  "preTaxCost",
  "preTaxEquityCost",
] as const;
export type ConvertibleBondResultKey = (typeof convertibleBondResultKeys)[number];

/** Every shown figure as a decimal string, the year table and the claims. */
export type ConvertibleBondFinancingFigures = { readonly status: "calculated" } & Readonly<
  Record<ConvertibleBondResultKey, string>
> & {
    readonly years: readonly ConvertibleBondYearRow[];
    readonly claims: ConvertibleBondClaims;
  };

/** An exact value numerator ÷ denominator, with a positive denominator. */
interface Exact {
  readonly numerator: bigint;
  readonly denominator: bigint;
}
const cents = (value: Exact) => roundedUnits(value.numerator, value.denominator);
const larger = (a: Exact, b: Exact) =>
  a.numerator * b.denominator >= b.numerator * a.denominator ? a : b;

/** PB_t: the coupons and the face value still to come, discounted at the straight-bond rate. */
function straightValue(units: ConvertibleBondUnits, coupon: bigint, yearsLeft: bigint): Exact {
  const rate = units.straightRate;
  const growth = PERCENT_UNITS + rate;
  let numerator = units.faceValue * PERCENT_UNITS ** yearsLeft;
  for (let year = 1n; year <= yearsLeft; year += 1n)
    numerator += coupon * PERCENT_UNITS ** year * growth ** (yearsLeft - year);
  return { numerator, denominator: growth ** yearsLeft };
}

/** CV_t = S0 × (1 + g)ᵗ × R. */
function conversionValue(units: ConvertibleBondUnits, year: bigint): Exact {
  return {
    numerator:
      units.sharePrice * units.conversionRatio * (PERCENT_UNITS + units.growthRate) ** year,
    denominator: PERCENT_UNITS ** year,
  };
}

interface YearValues {
  readonly straight: Exact;
  readonly conversion: Exact;
}

/** Each year end from issue to the call year, exact. */
function yearValues(units: ConvertibleBondUnits, coupon: bigint): YearValues[] {
  return Array.from({ length: Number(units.callYear) + 1 }, (_, index) => ({
    straight: straightValue(units, coupon, units.term - BigInt(index)),
    conversion: conversionValue(units, BigInt(index)),
  }));
}

const shownRow = (values: YearValues, year: number): ConvertibleBondYearRow => ({
  year,
  straightValue: fixed(cents(values.straight), 2),
  conversionValue: fixed(cents(values.conversion), 2),
  floorValue: fixed(cents(larger(values.straight, values.conversion)), 2),
});

const invalid = (code: ConvertibleBondRuleCode): ConvertibleBondFinancingInvalid => ({
  status: "invalid",
  issues: [{ path: [], code }],
});

/** The two rules the inputs break on their own, before anything is calculated. */
function inputRule(units: ConvertibleBondUnits): ConvertibleBondRuleCode | undefined {
  if (units.callYear > units.term) return "call_after_term";
  if (units.equityCost * PERCENT_UNITS <= units.straightRate * (PERCENT_UNITS - units.taxRate))
    return "range_empty";
  return undefined;
}

/** The coupons of years 1 to k, the last with what the investor receives at the call year. */
const investorFlows = (coupon: bigint, callYear: bigint, receives: bigint) =>
  Array.from({ length: Number(callYear) }, (_, index) =>
    BigInt(index + 1) === callYear ? coupon + receives : coupon,
  );

/** MA-39's shown figures and claims from a valid input, or the first whole-set rule it breaks. */
export function convertibleBondFigures(
  units: ConvertibleBondUnits,
): ConvertibleBondFinancingFigures | ConvertibleBondFinancingInvalid {
  const rule = inputRule(units);
  if (rule) return invalid(rule);
  const coupon = roundedUnits(units.faceValue * units.couponRate, PERCENT_UNITS);
  const values = yearValues(units, coupon);
  const atCall = values[values.length - 1] as YearValues;
  const conversionAtCall = cents(atCall.conversion);
  const receives = convertibleBondConverts(units, conversionAtCall)
    ? conversionAtCall
    : units.callPrice;
  const flows = investorFlows(coupon, units.callYear, receives);
  if (flows.reduce((total, flow) => total + flow, 0n) <= units.issuePrice)
    return invalid("irr_not_positive");
  const cost = internalRateOfReturn(units.issuePrice, flows);
  if (cost.status !== "value") return invalid("irr_out_of_range");
  const years = values.map(shownRow);
  const call = years[years.length - 1] as ConvertibleBondYearRow;
  return {
    status: "calculated",
    coupon: fixed(coupon, 2),
    straightValueAtCall: call.straightValue,
    conversionValueAtCall: call.conversionValue,
    floorValueAtCall: call.floorValue,
    investorReceives: fixed(receives, 2),
    preTaxCost: cost.rate,
    preTaxEquityCost: fixed(
      roundedUnits(units.equityCost * PERCENT_UNITS, PERCENT_UNITS - units.taxRate),
      2,
    ),
    years,
    claims: convertibleBondClaims(units, { conversionAtCall, flows }),
  };
}
