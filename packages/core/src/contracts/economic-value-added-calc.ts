import {
  type EconomicValueAddedClaims,
  economicValueAddedClaims,
} from "./economic-value-added-claims.ts";
import { fixed, roundedUnits } from "./exact-decimal.ts";

// FAMA-57 (D1213 ②): MA-24's exact calculation on the simplified (SASAC) basis. Amounts are whole
// cents and percentages whole 0.01 units, all BigInt: capital × rate in cents reaches about 6 ×
// 10^16, beyond 2^53. The after-tax adjustment and the capital charge are each rounded once;
// NOPAT, capital and EVA are then exact. ROIC is shown only, rounded to 0.01 points, and is null
// beyond ±9,999.99. Rounding is half away from zero. The claim gate is called once.

/** A valid input: amounts in cents, the tax and cost rates in 0.01 percent. */
export interface EconomicValueAddedUnits {
  readonly netProfit: bigint;
  readonly interest: bigint;
  readonly rdAdjust: bigint;
  readonly taxRate: bigint;
  readonly equity: bigint;
  readonly debt: bigint;
  readonly construction: bigint;
  readonly costRate: bigint;
}

/** Every shown figure as a decimal string; amounts in yuan, ROIC in percent. */
export interface EconomicValueAddedFigures {
  readonly status: "calculated";
  /** (I + R) × (1 − T), rounded once. */
  readonly adjustment: string;
  readonly nopat: string;
  readonly capital: string;
  /** capital × W, rounded once. */
  readonly charge: string;
  readonly eva: string;
  /** NOPAT / capital, shown only; null when beyond ±9,999.99. */
  readonly roic: string | null;
  readonly claims: EconomicValueAddedClaims;
}

/** 100% in 0.01 units. */
const WHOLE_PERCENT = 10_000n;
/** The widest ROIC shown, 9,999.99, in 0.01 points. */
const ROIC_LIMIT = 999_999n;
const yuan = (cents: bigint) => fixed(cents, 2);

const afterTaxAdjustment = ({ interest, rdAdjust, taxRate }: EconomicValueAddedUnits) =>
  roundedUnits((interest + rdAdjust) * (WHOLE_PERCENT - taxRate), WHOLE_PERCENT);

const adjustedCapital = ({ equity, debt, construction }: EconomicValueAddedUnits) =>
  equity + debt - construction;

/** NOPAT / capital in 0.01 points from the shown NOPAT, or null beyond the display range. */
function shownRoic(nopat: bigint, capital: bigint): string | null {
  const roic = roundedUnits(nopat * WHOLE_PERCENT, capital);
  const size = roic < 0n ? -roic : roic;
  return size > ROIC_LIMIT ? null : fixed(roic, 2);
}

/** MA-24's figures and claims from a valid input (capital above zero). */
export function economicValueAddedFigures(
  units: EconomicValueAddedUnits,
): EconomicValueAddedFigures {
  const adjustment = afterTaxAdjustment(units);
  const nopat = units.netProfit + adjustment;
  const capital = adjustedCapital(units);
  const charge = roundedUnits(capital * units.costRate, WHOLE_PERCENT);
  const eva = nopat - charge;
  return {
    status: "calculated",
    adjustment: yuan(adjustment),
    nopat: yuan(nopat),
    capital: yuan(capital),
    charge: yuan(charge),
    eva: yuan(eva),
    roic: shownRoic(nopat, capital),
    claims: economicValueAddedClaims({ eva, netProfit: units.netProfit }),
  };
}
