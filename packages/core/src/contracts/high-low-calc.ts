import { type HighLowClaims, type HighLowExact, highLowClaims } from "./high-low-claims.ts";
import { fixed, roundedUnits } from "./exact-decimal.ts";

// FAMA-51 (D1166 ②): MA-21's exact calculation. Activities are whole units and costs whole
// cents; b, a and the forecast y0 stay exact ratios over the activity difference and each is
// rounded once, half away from zero, for the page. y0 comes from the exact a and b, never from
// the shown ones (cases 9 and 13). The claim gate is called once and only its enums leave.

/** A valid input in whole units, rows in the order entered. */
export interface HighLowUnits {
  readonly rows: readonly { readonly activity: bigint; readonly cost: bigint }[];
  readonly forecast: bigint | null;
}

/** One period as the page shows it: its number (from 1), activity and cost. */
export interface HighLowPoint {
  readonly row: number;
  readonly activity: string;
  readonly cost: string;
}

/** Every figure as a decimal string; b to four places, a and y0 to two. */
export interface HighLowFigures {
  readonly status: "calculated";
  readonly high: HighLowPoint;
  readonly low: HighLowPoint;
  readonly variableRate: string;
  readonly fixedCost: string;
  /** Null when no forecast activity is entered. */
  readonly forecastCost: string | null;
  readonly claims: HighLowClaims;
}

/** b is shown in units of 0.0001 yuan, 100 to the cent. */
const B_UNITS_PER_CENT = 100n;

/** The index of the row with the highest activity, or the lowest; the rows hold no tie. */
function extremeIndex(units: HighLowUnits, higher: (a: bigint, b: bigint) => boolean) {
  let found = 0;
  units.rows.forEach((row, index) => {
    if (higher(row.activity, units.rows[found]?.activity ?? row.activity)) found = index;
  });
  return found;
}

/** b, a and y0 over the common denominator x high − x low. */
function exactLine(units: HighLowUnits, highIndex: number, lowIndex: number) {
  const high = units.rows[highIndex] ?? { activity: 0n, cost: 0n };
  const low = units.rows[lowIndex] ?? high;
  const denominator = high.activity - low.activity;
  const rise = high.cost - low.cost;
  const fixedNumerator = high.cost * denominator - rise * high.activity;
  const exact: HighLowExact = {
    variableRate: { numerator: rise, denominator },
    fixedCost: { numerator: fixedNumerator, denominator },
    high,
    low,
    costs: units.rows.map((row) => row.cost),
    forecast: units.forecast,
  };
  const forecast =
    units.forecast === null
      ? null
      : roundedUnits(fixedNumerator + rise * units.forecast, denominator);
  return { exact, forecast };
}

const money = (cents: bigint) => fixed(cents, 2);
const point = (units: HighLowUnits, index: number): HighLowPoint => {
  const row = units.rows[index] ?? { activity: 0n, cost: 0n };
  return { row: index + 1, activity: String(row.activity), cost: money(row.cost) };
};

/** MA-21's figures and claims from a valid input whose highest and lowest activity are unique. */
export function highLowFigures(units: HighLowUnits): HighLowFigures {
  const highIndex = extremeIndex(units, (a, b) => a > b);
  const lowIndex = extremeIndex(units, (a, b) => a < b);
  const { exact, forecast } = exactLine(units, highIndex, lowIndex);
  const { variableRate: b, fixedCost: a } = exact;
  return {
    status: "calculated",
    high: point(units, highIndex),
    low: point(units, lowIndex),
    variableRate: fixed(roundedUnits(b.numerator * B_UNITS_PER_CENT, b.denominator), 4),
    fixedCost: money(roundedUnits(a.numerator, a.denominator)),
    forecastCost: forecast === null ? null : money(forecast),
    claims: highLowClaims(exact),
  };
}
