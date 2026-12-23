import { type SaleLeasebackClaims, saleLeasebackClaims } from "./sale-leaseback-claims.ts";
import type { SaleLeasebackUnits } from "./sale-leaseback-fields.ts";
import { fixed, roundedUnits } from "./exact-decimal.ts";

// FAMA-88 (D1336): FA-43's exact layer. Amounts are whole cents and the discount rate whole
// hundredths of a percent, all BigInt. The annuity factor is an exact fraction; only two figures
// round, each once and half away from zero: the lease's present value L = R × A and the
// right-of-use asset CA × M ÷ FV. The rest add and subtract cents, and the recognised gain is the
// journal's balancing figure G = (FV − M) − (CA − ROU), so the entry balances exactly. Three
// whole-set rules come first, only for input without field issues, the first broken one reported.

export type SaleLeasebackRuleCode =
  | "fair_value_below_carrying"
  | "leaseback_not_positive"
  | "leaseback_whole_asset";
/** A whole-set rule is broken: its issue, without a field. */
export interface SaleLeasebackInvalid {
  readonly status: "invalid";
  readonly issues: readonly {
    readonly path: readonly [];
    readonly code: SaleLeasebackRuleCode;
  }[];
}

/** A sale: the three tables' figures as decimal strings, and the claims. */
export interface SaleLeasebackSaleFigures {
  readonly status: "calculated";
  readonly transfer: "sale";
  /** A, to four places, e.g. "7.7217". */
  readonly annuityFactor: string;
  /** L, the present value of the lease payments. */
  readonly presentValue: string;
  /** E = |P − FV|: extra financing above fair value, prepaid rent below it. */
  readonly offMarketAmount: string;
  /** M, the leaseback's present value at market terms. */
  readonly marketValue: string;
  readonly rightOfUseAsset: string;
  /** K = FV − CA. */
  readonly totalGain: string;
  /** G, the gain on the rights passed to the lessor. */
  readonly recognisedGain: string;
  /** RT = K − G, the part kept by the leaseback. */
  readonly retainedGain: string;
  readonly leaseLiability: string;
  /** The long-term payable: E above fair value, otherwise zero. */
  readonly extraFinancing: string;
  /** The journal's debits, equal to its credits. */
  readonly entryTotal: string;
  readonly claims: SaleLeasebackClaims;
}
/** Not a sale: the asset stays, the price received is a financial liability. */
export interface SaleLeasebackNotSaleFigures {
  readonly status: "calculated";
  readonly transfer: "notSale";
  readonly financialLiability: string;
  readonly entryTotal: string;
  readonly claims: SaleLeasebackClaims;
}
export type SaleLeasebackFigures = SaleLeasebackSaleFigures | SaleLeasebackNotSaleFigures;

/** One in hundredths of a percent: the rate's denominator. */
const RATE_SCALE = 10_000n;
/** The annuity factor is shown to four places. */
const FACTOR_PLACES = 4;
const FACTOR_SCALE = 10_000n;

/** `base` to a small whole power, by repeated multiplication. */
function power(base: bigint, exponent: bigint) {
  let result = 1n;
  for (let step = 0n; step < exponent; step += 1n) result *= base;
  return result;
}

/**
 * A = (1 − (1 + r)⁻ⁿ) ÷ r exactly, as a fraction: with g = 10,000 + rate,
 * A = 10,000 × (gⁿ − 10,000ⁿ) ÷ (rate × gⁿ).
 */
function annuityFactor(rate: bigint, term: bigint) {
  const grown = power(RATE_SCALE + rate, term);
  return {
    numerator: RATE_SCALE * (grown - power(RATE_SCALE, term)),
    denominator: rate * grown,
  };
}

/** The leaseback's figures every rule and the result need: A, L, LP and M. */
function leaseback(units: SaleLeasebackUnits) {
  const factor = annuityFactor(units.discountRate, units.term);
  const presentValue = roundedUnits(units.annualRent * factor.numerator, factor.denominator);
  const excess = units.price - units.fairValue;
  return {
    factor,
    presentValue,
    extraFinancing: excess > 0n ? excess : 0n,
    // L − E above fair value, L + E below it, L at it.
    marketValue: presentValue - excess,
  };
}

/** The first whole-set rule the input breaks: below carrying amount, then (a sale) M ≤ 0, M ≥ FV. */
export function saleLeasebackRuleCodes(units: SaleLeasebackUnits): SaleLeasebackRuleCode[] {
  if (units.fairValue < units.carryingAmount) return ["fair_value_below_carrying"];
  if (units.transfer === "notSale") return [];
  const { marketValue } = leaseback(units);
  if (marketValue <= 0n) return ["leaseback_not_positive"];
  return marketValue >= units.fairValue ? ["leaseback_whole_asset"] : [];
}

const cents = (value: bigint) => fixed(value, 2);

/** A sale's three tables, from a valid input that keeps every whole-set rule. */
function saleFigures(units: SaleLeasebackUnits): SaleLeasebackSaleFigures {
  const { carryingAmount, fairValue, price } = units;
  const { factor, presentValue, extraFinancing, marketValue } = leaseback(units);
  const rightOfUseAsset = roundedUnits(carryingAmount * marketValue, fairValue);
  const totalGain = fairValue - carryingAmount;
  const recognisedGain = fairValue - marketValue - (carryingAmount - rightOfUseAsset);
  const offMarket = price - fairValue;
  return {
    status: "calculated",
    transfer: "sale",
    annuityFactor: fixed(
      roundedUnits(factor.numerator * FACTOR_SCALE, factor.denominator),
      FACTOR_PLACES,
    ),
    presentValue: cents(presentValue),
    offMarketAmount: cents(offMarket < 0n ? -offMarket : offMarket),
    marketValue: cents(marketValue),
    rightOfUseAsset: cents(rightOfUseAsset),
    totalGain: cents(totalGain),
    recognisedGain: cents(recognisedGain),
    retainedGain: cents(totalGain - recognisedGain),
    leaseLiability: cents(presentValue - extraFinancing),
    extraFinancing: cents(extraFinancing),
    entryTotal: cents(price + rightOfUseAsset),
    claims: saleLeasebackClaims({ price, fairValue, marketValue }),
  };
}

/** FA-43's figures and claims from a valid input that keeps every whole-set rule. */
export function saleLeasebackFigures(units: SaleLeasebackUnits): SaleLeasebackFigures {
  if (units.transfer === "sale") return saleFigures(units);
  return {
    status: "calculated",
    transfer: "notSale",
    financialLiability: cents(units.price),
    entryTotal: cents(units.price),
    claims: saleLeasebackClaims(),
  };
}
