import { fixed, roundedUnits } from "./exact-decimal.ts";
import { presentValues } from "./lease-liability-calc.ts";
import {
  type LessorLeaseClaims,
  type LessorLeaseClassification,
  lessorLeaseClaims,
  lessorLeaseClassification,
} from "./lessor-lease-claims.ts";
import type { LessorLeaseUnits } from "./lessor-lease-fields.ts";

// FAMA-75 (D1309 ⑤): FA-38's exact layer, a lessor's end-of-period lease. Amounts are whole cents
// and the rate basis points (R = 10,000), all BigInt. FA-14's `presentValues` gives the rents
// still to come as exact fractions over (R + r)^j; the residual's share U × R^j joins them over the
// same denominator. PVp and FV are each rounded once from the exact sum; the tests compare the
// exact fractions. Each row of the schedule closes at the rounded exact value still to come and
// the interest is what the balances leave (as FA-14), so the interest adds up to the unearned
// income and the last row closes at U. Rounding is half a cent away from zero (roundedUnits).

export type LessorLeaseRuleCode = "term_exceeds_life";
/** The whole-set rule is broken: its issue, without a field. */
export interface LessorLeaseInvalid {
  readonly status: "invalid";
  readonly issues: readonly { readonly path: readonly []; readonly code: LessorLeaseRuleCode }[];
}

/** One row of the finance-income schedule, as decimal strings. */
export interface LessorLeaseRow {
  readonly period: number;
  readonly opening: string;
  readonly interest: string;
  readonly receipt: string;
  readonly closing: string;
}

/** Every figure as a decimal string; the finance-lease figures are null for an operating lease. */
export interface LessorLeaseFigures {
  readonly status: "calculated";
  readonly receiptsPresentValue: string;
  readonly fairValue: string;
  readonly classification: LessorLeaseClassification;
  readonly grossInvestment: string | null;
  readonly netInvestment: string | null;
  readonly unearnedFinanceIncome: string | null;
  readonly firstPeriodInterest: string | null;
  /** n × P: the rent over the term. */
  readonly totalRentalIncome: string;
  /** The finance-income schedule; empty for an operating lease. */
  readonly schedule: readonly LessorLeaseRow[];
  readonly claims: LessorLeaseClaims;
}

/** A lease term longer than the asset's useful life is outside this page. */
export function lessorLeaseRuleCodes(units: LessorLeaseUnits): LessorLeaseRuleCode[] {
  return units.periods > units.usefulLife ? ["term_exceeds_life"] : [];
}

const R = 10_000n;
const amount = (cents: bigint) => fixed(cents, 2);

/** `values[j]`, the exact value with j periods left: j rents and the residual, over (R + r)^j. */
function remainingNumerators(units: LessorLeaseUnits) {
  const count = Number(units.periods);
  const rents = presentValues(units.rent, units.ratePercent, count);
  return rents.map(({ numerator, denominator }, j) => ({
    rents: numerator,
    total: numerator + units.unguaranteedResidual * R ** BigInt(j),
    denominator,
  }));
}

type Remaining = ReturnType<typeof remainingNumerators>;

/** Row k closes at the rounded value of the n − k periods still to come; interest is the rest. */
function schedule(values: Remaining, rent: bigint): LessorLeaseRow[] {
  const cents = (j: number) => {
    const value = values[j] as Remaining[number];
    return roundedUnits(value.total, value.denominator);
  };
  const periods = values.length - 1;
  return Array.from({ length: periods }, (_, index) => {
    const opening = cents(periods - index);
    const closing = cents(periods - index - 1);
    const interest = closing - opening + rent;
    return {
      period: index + 1,
      opening: amount(opening),
      interest: amount(interest),
      receipt: amount(rent),
      closing: amount(closing),
    };
  });
}

/** FA-38's figures and claims from a valid input that meets the whole-set rule. */
export function lessorLeaseFigures(units: LessorLeaseUnits): LessorLeaseFigures {
  const values = remainingNumerators(units);
  const whole = values.at(-1) as Remaining[number];
  const claims = lessorLeaseClaims({
    periods: units.periods,
    usefulLife: units.usefulLife,
    receiptsNumerator: whole.rents,
    fairValueNumerator: whole.total,
  });
  const classification = lessorLeaseClassification(claims);
  const fairValue = roundedUnits(whole.total, whole.denominator);
  const finance = classification === "finance";
  const gross = units.periods * units.rent + units.unguaranteedResidual;
  const rows = finance ? schedule(values, units.rent) : [];
  return {
    status: "calculated",
    receiptsPresentValue: amount(roundedUnits(whole.rents, whole.denominator)),
    fairValue: amount(fairValue),
    classification,
    grossInvestment: finance ? amount(gross) : null,
    netInvestment: finance ? amount(fairValue) : null,
    unearnedFinanceIncome: finance ? amount(gross - fairValue) : null,
    firstPeriodInterest: rows[0]?.interest ?? null,
    totalRentalIncome: amount(units.periods * units.rent),
    schedule: rows,
    claims,
  };
}
