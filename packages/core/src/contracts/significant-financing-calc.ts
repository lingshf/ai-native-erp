import {
  type SignificantFinancingClaims,
  significantFinancingClaims,
} from "./significant-financing-claims.ts";
import type { SignificantFinancingUnits } from "./significant-financing-fields.ts";
import { fixed, roundedUnits } from "./exact-decimal.ts";

// FAMA-98 (D1364): FA-48's exact layer. The consideration K is whole cents, the interval n whole
// years and the rate in hundredths of a percent, all BigInt. With g = 10,000 + rate and
// b = 10,000, the balance after t years is K × gᵗ × bⁿ⁻ᵗ over one denominator: gⁿ when the payment
// is deferred (the balance grows from the present value to K) and bⁿ when it is paid in advance
// (from K to K grown). Powers are repeated BigInt products. Each balance is rounded once to the
// cent and each year's shown interest is the shown closing less the shown opening (FA-14's
// lease-liability-calc.ts), so rows add up and the last year needs no adjustment.

/** An interval of at most this many years ignores the financing component (PO rule 3). */
export const SIGNIFICANT_FINANCING_EXPEDIENT_YEARS = 1n;
/** 100 % in hundredths of a percent: the rate's unit. */
const WHOLE_RATE = 10_000n;

/** One year of table 2 as decimal strings: opening, interest and closing. */
export interface SignificantFinancingYear {
  readonly opening: string;
  readonly interest: string;
  readonly closing: string;
}

/** Table 1, table 2 and the claims as decimal strings; none is ever negative. */
export interface SignificantFinancingFigures {
  readonly status: "calculated";
  /** K, echoed in table 1. */
  readonly consideration: string;
  /** P: K under the expedient, else K discounted (deferred) or grown (advance). */
  readonly transactionPrice: string;
  /** F = |K − P|, also table 2's interest total. */
  readonly financingComponent: string;
  /** One row per year, none under the expedient. */
  readonly schedule: readonly SignificantFinancingYear[];
  readonly claims: SignificantFinancingClaims;
}

/** `base` multiplied by itself `exponent` times, exactly. */
function power(base: bigint, exponent: bigint): bigint {
  let product = 1n;
  for (let step = 0n; step < exponent; step += 1n) product *= base;
  return product;
}

const cents = (numerator: bigint, denominator: bigint) => roundedUnits(numerator, denominator);

/** The balances B₀…Bₙ rounded to cents, and their shared exact denominator. */
function roundedBalances({
  timing,
  consideration,
  years,
  discountRate,
}: SignificantFinancingUnits) {
  const grown = WHOLE_RATE + discountRate;
  const denominator = power(timing === "deferred" ? grown : WHOLE_RATE, years);
  const balances: bigint[] = [];
  for (let year = 0n; year <= years; year += 1n) {
    const numerator = consideration * power(grown, year) * power(WHOLE_RATE, years - year);
    balances.push(cents(numerator, denominator));
  }
  return { balances, denominator, first: consideration * power(WHOLE_RATE, years) };
}

/** Table 2 from the rounded balances: shown interest = shown closing − shown opening. */
function schedule(balances: readonly bigint[]): SignificantFinancingYear[] {
  return balances.slice(1).map((closing, index) => ({
    opening: fixed(balances[index], 2),
    interest: fixed(closing - balances[index], 2),
    closing: fixed(closing, 2),
  }));
}

/** P and K over one exact denominator: P is the first balance (deferred) or the last (advance). */
function exactPrice(units: SignificantFinancingUnits) {
  const { balances, denominator, first } = roundedBalances(units);
  const grown = WHOLE_RATE + units.discountRate;
  const last = units.consideration * power(grown, units.years);
  const price = units.timing === "deferred" ? first : last;
  return { balances, denominator, price, consideration: units.consideration * denominator };
}

/** FA-48's figures and claims from a valid input; there is no whole-set rule. */
export function significantFinancingFigures(
  units: SignificantFinancingUnits,
): SignificantFinancingFigures {
  const expedientApplied = units.years <= SIGNIFICANT_FINANCING_EXPEDIENT_YEARS;
  const exact = expedientApplied
    ? {
        balances: [],
        denominator: 1n,
        price: units.consideration,
        consideration: units.consideration,
      }
    : exactPrice(units);
  const component = exact.price - exact.consideration;
  return {
    status: "calculated",
    consideration: fixed(units.consideration, 2),
    transactionPrice: fixed(cents(exact.price, exact.denominator), 2),
    financingComponent: fixed(cents(component < 0n ? -component : component, exact.denominator), 2),
    schedule: schedule(exact.balances),
    claims: significantFinancingClaims({ expedientApplied, ...exact }),
  };
}
