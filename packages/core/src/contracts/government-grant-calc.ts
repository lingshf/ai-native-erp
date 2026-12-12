import { fixed, roundedUnits } from "./exact-decimal.ts";
import { type GovernmentGrantClaims, governmentGrantClaims } from "./government-grant-claims.ts";

// FAMA-52 (D1173 ②): FA-26's exact calculation in whole cents. Each column spreads its amount over
// the life by cumulative rounding: year k is round(k·X / n) − round((k − 1)·X / n), half away from
// zero, so every column adds up to X exactly. The gross method depreciates C − R and releases G;
// the net method depreciates C − R − G. The claim gate is called once and only its values leave.

/** A valid input in whole cents and years. */
export interface GovernmentGrantUnits {
  readonly cost: bigint;
  readonly residual: bigint;
  readonly life: bigint;
  readonly grant: bigint;
}

/** One row of the schedule as decimal strings to the cent; `difference` may be negative. */
export interface GovernmentGrantAmounts {
  readonly grossDepreciation: string;
  readonly release: string;
  readonly grossNet: string;
  readonly netDepreciation: string;
  readonly difference: string;
}
export interface GovernmentGrantYear extends GovernmentGrantAmounts {
  /** Counted from 1. */
  readonly year: number;
}

/** Every year of the life, the totals row and the claims. */
export interface GovernmentGrantFigures {
  readonly status: "calculated";
  readonly schedule: readonly GovernmentGrantYear[];
  readonly totals: GovernmentGrantAmounts;
  readonly claims: GovernmentGrantClaims;
}

/** One year in cents. */
interface Cents {
  readonly grossDepreciation: bigint;
  readonly release: bigint;
  readonly netDepreciation: bigint;
}

/** `amount` spread over `life` years by cumulative rounding. */
function spread(amount: bigint, life: bigint): bigint[] {
  const upTo = (year: bigint) => roundedUnits(year * amount, life);
  return Array.from({ length: Number(life) }, (_, at) => upTo(BigInt(at + 1)) - upTo(BigInt(at)));
}

const money = (cents: bigint) => fixed(cents, 2);
const grossNet = (year: Cents) => year.grossDepreciation - year.release;
const difference = (year: Cents) => grossNet(year) - year.netDepreciation;

function amounts(year: Cents): GovernmentGrantAmounts {
  return {
    grossDepreciation: money(year.grossDepreciation),
    release: money(year.release),
    grossNet: money(grossNet(year)),
    netDepreciation: money(year.netDepreciation),
    difference: money(difference(year)),
  };
}

const add = (a: Cents, b: Cents): Cents => ({
  grossDepreciation: a.grossDepreciation + b.grossDepreciation,
  release: a.release + b.release,
  netDepreciation: a.netDepreciation + b.netDepreciation,
});

/** FA-26's schedule, totals and claims from a valid input. */
export function governmentGrantFigures(units: GovernmentGrantUnits): GovernmentGrantFigures {
  const depreciable = units.cost - units.residual;
  const gross = spread(depreciable, units.life);
  const release = spread(units.grant, units.life);
  const net = spread(depreciable - units.grant, units.life);
  const years: Cents[] = gross.map((grossDepreciation, at) => ({
    grossDepreciation,
    release: release[at] ?? 0n,
    netDepreciation: net[at] ?? 0n,
  }));
  const zero: Cents = { grossDepreciation: 0n, release: 0n, netDepreciation: 0n };
  return {
    status: "calculated",
    schedule: years.map((year, at) => ({ year: at + 1, ...amounts(year) })),
    totals: amounts(years.reduce(add, zero)),
    claims: governmentGrantClaims({
      differences: years.map(difference),
      grossNets: years.map(grossNet),
      full: units.grant === depreciable,
    }),
  };
}
