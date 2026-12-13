import { fixed, roundedUnits } from "./exact-decimal.ts";
import {
  type InvestmentPropertyClaims,
  investmentPropertyClaims,
} from "./investment-property-claims.ts";

// FAMA-54 (D1183 ②): FA-27's exact calculation in whole cents. The cost model depreciates C − R
// over the life by cumulative rounding: year k is round(k·X / n) − round((k − 1)·X / n), half away
// from zero. The fair value model does not depreciate; each year's change FV_k − FV_{k−1} (FV_0 =
// C) goes to profit or loss. The cumulative difference is FV_k − CA_k, exactly. The claim gate is
// called once and only its values leave.

/** A valid input in whole cents and years; the compared years are `fairValues.length`. */
export interface InvestmentPropertyUnits {
  readonly cost: bigint;
  readonly residual: bigint;
  readonly life: bigint;
  readonly fairValues: readonly bigint[];
}

/** The totals row as decimal strings to the cent. */
export interface InvestmentPropertyTotals {
  readonly costDepreciation: string;
  readonly fairValueChange: string;
  /** Fair value model − cost model; always FV_m − CA_m. */
  readonly difference: string;
}
/** One compared year; `fairValueChange`, `difference` and `cumulative` may be negative. */
export interface InvestmentPropertyYear extends InvestmentPropertyTotals {
  /** Counted from 1. */
  readonly year: number;
  readonly costCarrying: string;
  readonly fairValue: string;
  readonly cumulative: string;
}
/** Both models' carrying amounts at the end of the last compared year. */
export interface InvestmentPropertyEnd {
  readonly costCarrying: string;
  readonly fairValue: string;
}

/** Every compared year, the totals row, the end and the claims. */
export interface InvestmentPropertyFigures {
  readonly status: "calculated";
  readonly schedule: readonly InvestmentPropertyYear[];
  /** m, the number of compared years. */
  readonly years: number;
  readonly totals: InvestmentPropertyTotals;
  readonly end: InvestmentPropertyEnd;
  readonly claims: InvestmentPropertyClaims;
}

const money = (cents: bigint) => fixed(cents, 2);
const sum = (values: readonly bigint[]) => values.reduce((total, value) => total + value, 0n);

/** The first `years` years of `amount` spread over `life` years by cumulative rounding. */
function spread(amount: bigint, life: bigint, years: number): bigint[] {
  const upTo = (year: number) => roundedUnits(BigInt(year) * amount, life);
  return Array.from({ length: years }, (_, at) => upTo(at + 1) - upTo(at));
}

/** One year's cents: the cost model's depreciation and carrying amount, the fair value and change. */
interface Cents {
  readonly depreciation: bigint;
  readonly carrying: bigint;
  readonly fairValue: bigint;
  readonly change: bigint;
}

function yearsInCents(units: InvestmentPropertyUnits): Cents[] {
  const depreciation = spread(units.cost - units.residual, units.life, units.fairValues.length);
  let carrying = units.cost;
  let previous = units.cost;
  return units.fairValues.map((fairValue, at) => {
    const charged = depreciation[at] ?? 0n;
    carrying -= charged;
    const change = fairValue - previous;
    previous = fairValue;
    return { depreciation: charged, carrying, fairValue, change };
  });
}

function yearRow(year: Cents, at: number): InvestmentPropertyYear {
  return {
    year: at + 1,
    costDepreciation: money(year.depreciation),
    costCarrying: money(year.carrying),
    fairValue: money(year.fairValue),
    fairValueChange: money(year.change),
    difference: money(year.change + year.depreciation),
    cumulative: money(year.fairValue - year.carrying),
  };
}

/** FA-27's schedule, totals, end and claims from a valid input with at least one year. */
export function investmentPropertyFigures(
  units: InvestmentPropertyUnits,
): InvestmentPropertyFigures {
  const years = yearsInCents(units);
  const last = years.at(-1);
  if (!last) throw new RangeError("at least one compared year");
  const depreciation = sum(years.map((year) => year.depreciation));
  const change = sum(years.map((year) => year.change));
  return {
    status: "calculated",
    schedule: years.map(yearRow),
    years: years.length,
    totals: {
      costDepreciation: money(depreciation),
      fairValueChange: money(change),
      difference: money(change + depreciation),
    },
    end: { costCarrying: money(last.carrying), fairValue: money(last.fairValue) },
    claims: investmentPropertyClaims({
      cumulative: last.fairValue - last.carrying,
      changes: years.map((year) => year.change),
    }),
  };
}
